-- Stage 4. Run once in this project's Supabase SQL Editor as postgres.
-- The transaction rolls back completely if any statement fails.
begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null check (char_length(btrim(email)) between 3 and 320),
  name text not null check (char_length(btrim(name)) between 1 and 100)
);
create unique index users_email_unique on public.users (lower(btrim(email)));

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  owner_id uuid not null references public.users(id) on delete restrict
);
create index boards_owner_index on public.boards(owner_id);

create table public.board_members (
  board_id uuid not null references public.boards(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete restrict,
  role text not null check (role in ('owner', 'member')),
  primary key (board_id, user_id)
);
create index board_members_user_index on public.board_members(user_id);

create table public.columns (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  position integer not null check (position >= 0),
  constraint columns_board_position_unique unique (board_id, position)
    deferrable initially immediate
);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  column_id uuid not null references public.columns(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null check (char_length(btrim(description)) between 1 and 5000),
  assignee_id uuid not null references public.users(id) on delete restrict,
  due_date date not null,
  position integer not null check (position >= 0),
  constraint cards_column_position_unique unique (column_id, position)
    deferrable initially immediate
);
create index cards_assignee_index on public.cards(assignee_id);

-- Profiles mirror provider data, not passwords or board permissions.
create function private.sync_auth_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is null then
    raise exception 'This application requires an email address';
  end if;
  insert into public.users(id, email, name)
  values (
    new.id,
    lower(btrim(new.email)),
    left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(new.email, '@', 1)), 100)
  )
  on conflict (id) do update set email = excluded.email, name = excluded.name;
  return new;
end;
$$;

create trigger sync_kanban_auth_profile
after insert or update of email, raw_user_meta_data on auth.users
for each row execute function private.sync_auth_profile();

-- Include accounts created before this migration, if any.
insert into public.users(id, email, name)
select id, lower(btrim(email)),
  left(coalesce(nullif(btrim(raw_user_meta_data ->> 'name'), ''),
    split_part(email, '@', 1)), 100)
from auth.users where email is not null;

-- Small read helpers avoid RLS policies recursively querying themselves.
-- They always derive the current user from auth.uid(), not a submitted user ID.
create function private.can_access_board(target_board uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and (
    exists (select 1 from public.boards
      where id = target_board and owner_id = auth.uid())
    or exists (select 1 from public.board_members
      where board_id = target_board and user_id = auth.uid())
  );
$$;

create function private.can_read_profile(target_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and (
    target_user = auth.uid()
    or exists (
      select 1 from public.board_members me
      join public.board_members teammate on teammate.board_id = me.board_id
      where me.user_id = auth.uid() and teammate.user_id = target_user
    )
  );
$$;

-- Validate the final transaction state, so creating a board and its owner
-- membership in separate statements of ONE transaction is allowed.
create function private.check_board_memberships()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  affected_board uuid;
  board_owner uuid;
begin
  for affected_board in
    select distinct value from unnest(array[
      coalesce((to_jsonb(old) ->> 'board_id')::uuid, (to_jsonb(old) ->> 'id')::uuid),
      coalesce((to_jsonb(new) ->> 'board_id')::uuid, (to_jsonb(new) ->> 'id')::uuid)
    ]) as affected(value) where value is not null
  loop
    select owner_id into board_owner from public.boards where id = affected_board;
    if not found then continue; end if; -- The board may have been deleted.

    if (select count(*) from public.board_members
        where board_id = affected_board and role = 'owner') <> 1
      or not exists (select 1 from public.board_members
        where board_id = affected_board and user_id = board_owner and role = 'owner')
    then
      raise exception 'Board must have exactly one owner membership matching owner_id';
    end if;

    if exists (
      select 1 from public.cards card
      join public.columns col on col.id = card.column_id
      left join public.board_members member
        on member.board_id = col.board_id and member.user_id = card.assignee_id
      where col.board_id = affected_board and member.user_id is null
    ) then
      raise exception 'Reassign tasks before removing their board member';
    end if;
  end loop;
  return null;
end;
$$;

create constraint trigger boards_owner_membership_check
after insert or update or delete on public.boards
deferrable initially deferred for each row
execute function private.check_board_memberships();

create constraint trigger board_members_integrity_check
after insert or update or delete on public.board_members
deferrable initially deferred for each row
execute function private.check_board_memberships();

create function private.check_card_assignee()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare target_board uuid;
begin
  select board_id into target_board from public.columns where id = new.column_id;
  if target_board is null then raise exception 'Column does not exist'; end if;
  -- All later structural write functions use this same board lock.
  perform 1 from public.boards where id = target_board for update;
  if not exists (select 1 from public.board_members
    where board_id = target_board and user_id = new.assignee_id)
  then raise exception 'Assignee must belong to this board'; end if;
  return new;
end;
$$;

create trigger cards_assignee_check
before insert or update of column_id, assignee_id on public.cards
for each row execute function private.check_card_assignee();

-- No user can change the authoritative owner through a future generic update.
create function private.prevent_owner_transfer()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Ownership transfer is not supported';
  end if;
  return new;
end;
$$;
create trigger boards_owner_immutable before update of owner_id on public.boards
for each row execute function private.prevent_owner_transfer();

alter table public.users enable row level security;
alter table public.boards enable row level security;
alter table public.board_members enable row level security;
alter table public.columns enable row level security;
alter table public.cards enable row level security;

revoke all on public.users, public.boards, public.board_members,
  public.columns, public.cards from public, anon, authenticated;
grant select on public.users, public.boards, public.board_members,
  public.columns, public.cards to authenticated;

revoke all on function private.sync_auth_profile() from public, anon, authenticated;
revoke all on function private.check_board_memberships() from public, anon, authenticated;
revoke all on function private.check_card_assignee() from public, anon, authenticated;
revoke all on function private.prevent_owner_transfer() from public, anon, authenticated;
revoke all on function private.can_access_board(uuid) from public, anon, authenticated;
revoke all on function private.can_read_profile(uuid) from public, anon, authenticated;
grant execute on function private.can_access_board(uuid) to authenticated;
grant execute on function private.can_read_profile(uuid) to authenticated;

create policy users_read_shared_profiles on public.users
for select to authenticated using (private.can_read_profile(id));
create policy boards_read_participants on public.boards
for select to authenticated using (private.can_access_board(id));
create policy board_members_read_participants on public.board_members
for select to authenticated using (private.can_access_board(board_id));
create policy columns_read_participants on public.columns
for select to authenticated using (private.can_access_board(board_id));
create policy cards_read_participants on public.cards
for select to authenticated using (exists (
  select 1 from public.columns col
  where col.id = column_id and private.can_access_board(col.board_id)
));

-- Authenticated reads are now protected; direct writes remain denied.
-- Stages 6–10 add individual authorized write RPCs with explicit grants.
notify pgrst, 'reload schema';
commit;

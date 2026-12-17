-- Stage 6. Run once AFTER 202612140001_schema_and_security.sql.
-- Adds functions only; preserves the five-table schema and existing data.
begin;

create function public.create_board(board_name text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare new_board uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if board_name is null or char_length(btrim(board_name)) not between 1 and 100 then
    raise exception 'Board name must contain 1 to 100 characters' using errcode = '22023';
  end if;
  insert into public.boards(name, owner_id)
  values (btrim(board_name), auth.uid()) returning id into new_board;
  insert into public.board_members(board_id, user_id, role)
  values (new_board, auth.uid(), 'owner');
  insert into public.columns(board_id, title, position) values
    (new_board, 'To Do', 0), (new_board, 'In Progress', 1), (new_board, 'Done', 2);
  return new_board;
end;
$$;

create function public.rename_board(target_board uuid, board_name text)
returns void language plpgsql security definer set search_path = ''
as $$
declare board_owner uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  select owner_id into board_owner from public.boards where id = target_board for update;
  if not found or board_owner <> auth.uid() then
    raise exception 'Board unavailable or permission denied' using errcode = '42501';
  end if;
  if board_name is null or char_length(btrim(board_name)) not between 1 and 100 then
    raise exception 'Board name must contain 1 to 100 characters' using errcode = '22023';
  end if;
  update public.boards set name = btrim(board_name) where id = target_board;
end;
$$;

create function public.delete_board(target_board uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare board_owner uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  select owner_id into board_owner from public.boards where id = target_board for update;
  if not found or board_owner <> auth.uid() then
    raise exception 'Board unavailable or permission denied' using errcode = '42501';
  end if;
  delete from public.boards where id = target_board;
end;
$$;

-- Elevated functions authorize explicitly. Raw application writes remain denied.
revoke all on function public.create_board(text) from public, anon, authenticated;
revoke all on function public.rename_board(uuid, text) from public, anon, authenticated;
revoke all on function public.delete_board(uuid) from public, anon, authenticated;
grant execute on function public.create_board(text) to authenticated;
grant execute on function public.rename_board(uuid, text) to authenticated;
grant execute on function public.delete_board(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;

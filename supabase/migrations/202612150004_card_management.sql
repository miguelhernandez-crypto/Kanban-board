-- Stage 8. Run once after the Stage 4, 6 and 7 migrations.
begin;

create function public.create_card(target_board uuid, target_column uuid,
  card_title text, card_description text, card_assignee uuid, card_due_date date)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare new_card uuid; next_position integer;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform 1 from public.boards where id = target_board for update;
  if not found or not private.can_access_board(target_board) then
    raise exception 'Board unavailable or permission denied' using errcode = '42501';
  end if;
  if not exists (select 1 from public.columns where id = target_column and board_id = target_board) then
    raise exception 'Column unavailable or permission denied' using errcode = '42501';
  end if;
  if card_title is null or char_length(btrim(card_title)) not between 1 and 200
    or card_description is null or char_length(btrim(card_description)) not between 1 and 5000
    or card_assignee is null or card_due_date is null
  then raise exception 'All card fields are required and must meet length limits' using errcode = '22023'; end if;
  select coalesce(max(position), -1) + 1 into next_position
    from public.cards where column_id = target_column;
  insert into public.cards(column_id, title, description, assignee_id, due_date, position)
  values (target_column, btrim(card_title), btrim(card_description), card_assignee, card_due_date, next_position)
  returning id into new_card;
  -- The Stage 4 trigger enforces same-board assignment as well.
  return new_card;
end;
$$;

create function public.update_card(target_board uuid, target_card uuid,
  card_title text, card_description text, card_assignee uuid, card_due_date date)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform 1 from public.boards where id = target_board for update;
  if not found or not private.can_access_board(target_board) then
    raise exception 'Board unavailable or permission denied' using errcode = '42501';
  end if;
  if not exists (select 1 from public.cards card join public.columns col on col.id = card.column_id
    where card.id = target_card and col.board_id = target_board)
  then raise exception 'Card unavailable or permission denied' using errcode = '42501'; end if;
  if card_title is null or char_length(btrim(card_title)) not between 1 and 200
    or card_description is null or char_length(btrim(card_description)) not between 1 and 5000
    or card_assignee is null or card_due_date is null
  then raise exception 'All card fields are required and must meet length limits' using errcode = '22023'; end if;
  update public.cards set title = btrim(card_title), description = btrim(card_description),
    assignee_id = card_assignee, due_date = card_due_date where id = target_card;
  -- Metadata edits do not change a card's column or position.
end;
$$;

create function public.delete_card(target_board uuid, target_card uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare source_column uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform 1 from public.boards where id = target_board for update;
  if not found or not private.can_access_board(target_board) then
    raise exception 'Board unavailable or permission denied' using errcode = '42501';
  end if;
  select card.column_id into source_column from public.cards card
    join public.columns col on col.id = card.column_id
    where card.id = target_card and col.board_id = target_board;
  if not found then raise exception 'Card unavailable or permission denied' using errcode = '42501'; end if;
  delete from public.cards where id = target_card;
  set constraints public.cards_column_position_unique deferred;
  with ordered as (
    select id, (row_number() over (order by position, id) - 1)::integer as new_position
    from public.cards where column_id = source_column
  )
  update public.cards set position = ordered.new_position from ordered where public.cards.id = ordered.id;
end;
$$;

revoke all on function public.create_card(uuid,uuid,text,text,uuid,date) from public, anon, authenticated;
revoke all on function public.update_card(uuid,uuid,text,text,uuid,date) from public, anon, authenticated;
revoke all on function public.delete_card(uuid,uuid) from public, anon, authenticated;
grant execute on function public.create_card(uuid,uuid,text,text,uuid,date) to authenticated;
grant execute on function public.update_card(uuid,uuid,text,text,uuid,date) to authenticated;
grant execute on function public.delete_card(uuid,uuid) to authenticated;
notify pgrst, 'reload schema';
commit;

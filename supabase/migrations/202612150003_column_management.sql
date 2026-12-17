-- Stage 7. Run once after the Stage 4 and Stage 6 migrations.
begin;

create function public.add_column(target_board uuid, column_title text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare board_owner uuid; next_position integer; new_column uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  -- Serialize additions on this board so simultaneous saves get distinct positions.
  select owner_id into board_owner from public.boards where id = target_board for update;
  if not found or board_owner <> auth.uid() then
    raise exception 'Board unavailable or permission denied' using errcode = '42501';
  end if;
  if column_title is null or char_length(btrim(column_title)) not between 1 and 100 then
    raise exception 'Column title must contain 1 to 100 characters' using errcode = '22023';
  end if;
  select coalesce(max(position), -1) + 1 into next_position
    from public.columns where board_id = target_board;
  insert into public.columns(board_id, title, position)
  values (target_board, btrim(column_title), next_position) returning id into new_column;
  return new_column;
end;
$$;

create function public.rename_column(target_board uuid, target_column uuid, column_title text)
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
  if column_title is null or char_length(btrim(column_title)) not between 1 and 100 then
    raise exception 'Column title must contain 1 to 100 characters' using errcode = '22023';
  end if;
  update public.columns set title = btrim(column_title)
  where id = target_column and board_id = target_board;
  if not found then
    raise exception 'Column unavailable or permission denied' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.add_column(uuid, text) from public, anon, authenticated;
revoke all on function public.rename_column(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.add_column(uuid, text) to authenticated;
grant execute on function public.rename_column(uuid, uuid, text) to authenticated;
notify pgrst, 'reload schema';
commit;

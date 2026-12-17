-- Stage 9. Run once after the earlier migrations.
begin;
create function public.move_card(target_board uuid, target_card uuid, source_column uuid,
  target_column uuid, target_index integer, expected_source uuid[], expected_destination uuid[])
returns void language plpgsql security definer set search_path = ''
as $$
declare
  actual_source_column uuid;
  actual_source uuid[];
  actual_destination uuid[];
  source_after uuid[];
  destination_base uuid[];
  destination_after uuid[];
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  -- Card creation/deletion and all moves use the same per-board lock.
  perform 1 from public.boards where id = target_board for update;
  if not found or not private.can_access_board(target_board) then
    raise exception 'Board unavailable or permission denied' using errcode = '42501';
  end if;
  select card.column_id into actual_source_column from public.cards card
    join public.columns col on col.id = card.column_id
    where card.id = target_card and col.board_id = target_board;
  if not found or not exists(select 1 from public.columns where id=target_column and board_id=target_board) then
    raise exception 'Card or column unavailable' using errcode = '42501';
  end if;
  if actual_source_column is distinct from source_column then
    raise exception 'Board order changed; refresh and retry' using errcode = '40001';
  end if;
  select coalesce(array_agg(id order by position,id), '{}'::uuid[]) into actual_source
    from public.cards where column_id=source_column;
  select coalesce(array_agg(id order by position,id), '{}'::uuid[]) into actual_destination
    from public.cards where column_id=target_column;
  if expected_source is distinct from actual_source or expected_destination is distinct from actual_destination then
    raise exception 'Board order changed; refresh and retry' using errcode = '40001';
  end if;
  source_after := array_remove(actual_source,target_card);
  destination_base := array_remove(actual_destination,target_card);
  if target_index is null or target_index < 0 or target_index > cardinality(destination_base) then
    raise exception 'Invalid destination position' using errcode = '22023';
  end if;
  destination_after := coalesce(destination_base[1:target_index], '{}'::uuid[])
    || array[target_card]
    || coalesce(destination_base[target_index+1:cardinality(destination_base)], '{}'::uuid[]);
  set constraints public.cards_column_position_unique deferred;
  update public.cards set column_id=target_column where id=target_card;
  if source_column <> target_column then
    update public.cards set position=ordered.ordinal::integer-1
    from unnest(source_after) with ordinality as ordered(id,ordinal)
    where public.cards.id=ordered.id;
  end if;
  update public.cards set position=ordered.ordinal::integer-1
    from unnest(destination_after) with ordinality as ordered(id,ordinal)
    where public.cards.id=ordered.id;
end;
$$;
revoke all on function public.move_card(uuid,uuid,uuid,uuid,integer,uuid[],uuid[]) from public,anon,authenticated;
grant execute on function public.move_card(uuid,uuid,uuid,uuid,integer,uuid[],uuid[]) to authenticated;
notify pgrst, 'reload schema';
commit;

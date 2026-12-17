-- Stage 10. Run once after the earlier migrations. No email or new tables.
begin;
create function public.invite_board_member(target_board uuid, member_email text)
returns text language plpgsql security definer set search_path = ''
as $$
declare board_owner uuid; teammate uuid; normalized_email text;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select owner_id into board_owner from public.boards where id=target_board for update;
  if not found or board_owner<>auth.uid() then
    raise exception 'Board unavailable or permission denied' using errcode='42501';
  end if;
  normalized_email:=lower(btrim(member_email));
  if normalized_email is null or char_length(normalized_email) not between 3 and 320
    or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  then raise exception 'A valid email is required' using errcode='22023'; end if;
  -- Exact lookup happens only after ownership has been verified.
  select id into teammate from public.users where lower(btrim(email))=normalized_email;
  if not found then return 'registration_required'; end if;
  insert into public.board_members(board_id,user_id,role) values(target_board,teammate,'member')
  on conflict(board_id,user_id) do nothing;
  if found then return 'added'; end if;
  return 'already_member';
end;
$$;

create function public.remove_board_member(target_board uuid, target_user uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare board_owner uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select owner_id into board_owner from public.boards where id=target_board for update;
  if not found or board_owner<>auth.uid() then
    raise exception 'Board unavailable or permission denied' using errcode='42501';
  end if;
  if target_user=board_owner then
    raise exception 'The owner cannot be removed' using errcode='22023';
  end if;
  if not exists(select 1 from public.board_members where board_id=target_board and user_id=target_user) then
    raise exception 'Member unavailable or permission denied' using errcode='42501';
  end if;
  -- Reassignment and removal share a transaction and the board's mutation lock.
  update public.cards set assignee_id=board_owner
  where assignee_id=target_user and column_id in (select id from public.columns where board_id=target_board);
  delete from public.board_members where board_id=target_board and user_id=target_user;
end;
$$;

revoke all on function public.invite_board_member(uuid,text) from public,anon,authenticated;
revoke all on function public.remove_board_member(uuid,uuid) from public,anon,authenticated;
grant execute on function public.invite_board_member(uuid,text) to authenticated;
grant execute on function public.remove_board_member(uuid,uuid) to authenticated;
notify pgrst, 'reload schema';
commit;

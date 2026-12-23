begin;
do $$begin
 if exists(select 1 from public.user_roles where role='recipient') then
  raise exception 'Use an isolated test project when a recipient is linked';
 end if;
end$$;
insert into auth.users(id,email,email_confirmed_at) values
 ('e5000000-0000-4000-8000-000000000001','xodo-avatar-test@example.invalid',now()),
 ('e5000000-0000-4000-8000-000000000002','xodo-avatar-outsider@example.invalid',now());
insert into public.user_roles(user_id,role) values('e5000000-0000-4000-8000-000000000001','recipient');
set local role authenticated;
select set_config('request.jwt.claim.sub','e5000000-0000-4000-8000-000000000002',true);
do $$begin
 begin
  perform public.set_avatar_preferences('cat','rose',true);
  raise exception 'Unlinked account changed avatar settings';
 exception when insufficient_privilege then null;
 end;
end$$;
select set_config('request.jwt.claim.sub','e5000000-0000-4000-8000-000000000001',true);
select public.set_avatar_preferences('cat','rose',true);
do $$begin
 if not exists(select 1 from public.get_avatar_preferences() where avatar_style='cat' and avatar_background='rose' and avatar_festive) then
  raise exception 'Avatar preferences were not saved';
 end if;
end$$;
rollback;

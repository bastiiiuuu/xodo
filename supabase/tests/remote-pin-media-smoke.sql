-- Run as one transaction on an initialized, unclaimed installation only.
-- No real PIN is read, reset or supplied. No Storage object is created.
begin;
set local lock_timeout = '2s';
set local statement_timeout = '15s';
do $$begin
 if exists(select from public.recipient_pin) or exists(select from public.user_roles where role='recipient')
 then raise exception 'Requires an unclaimed test slot'; end if;
end$$;

insert into auth.users(id,email,email_confirmed_at) values
 ('ea300000-0000-4000-8000-000000000001','fixture-one@example.invalid',now()),
 ('ea300000-0000-4000-8000-000000000002','fixture-two@example.invalid',now()),
 ('ea300000-0000-4000-8000-000000000003','fixture-three@example.invalid',now());
insert into public.user_roles(user_id,role) values
 ('ea300000-0000-4000-8000-000000000001','admin'),
 ('ea300000-0000-4000-8000-000000000002','recipient');
insert into public.recipient_pin(singleton,pin_hash)
 values(true,extensions.crypt('2468',extensions.gen_salt('bf',10)));
insert into public.media_assets(owner_id,object_path,section,state,mime_type,byte_size,content_hash)
 values('ea300000-0000-4000-8000-000000000001','fixture/pending','home','pending','image/jpeg',200,repeat('a',64)),
 ('ea300000-0000-4000-8000-000000000001','fixture/published','home','published','image/jpeg',210,repeat('b',64));

set local role authenticated;
select set_config('request.jwt.claim.sub','ea300000-0000-4000-8000-000000000003',true);
do $$begin
 if exists(select from public.media_assets) then raise exception 'Unassigned user saw media'; end if;
 begin
  perform public.verify_recipient_pin('2468');
  raise exception 'Unassigned user checked PIN';
 exception when insufficient_privilege then null; end;
end$$;

select set_config('request.jwt.claim.sub','ea300000-0000-4000-8000-000000000002',true);
do $$begin
 if exists(select from public.media_assets where object_path='fixture/pending')
 or not exists(select from public.media_assets where object_path='fixture/published')
 then raise exception 'Wrong visibility of media'; end if;
 begin
  perform 1 from public.recipient_pin;
  raise exception 'Recipient can inspect PIN table';
 exception when insufficient_privilege then null; end;
 begin
  perform public.set_recipient_pin('0000');
  raise exception 'Recipient can set PIN';
 exception when insufficient_privilege then null; end;
 for i in 1..4 loop
  if public.verify_recipient_pin('0000') is distinct from 'invalid' then raise exception 'Wrong attempt count'; end if;
 end loop;
 if public.verify_recipient_pin('0000') is distinct from 'locked' then raise exception 'Lock missing'; end if;
 if public.verify_recipient_pin('2468') is distinct from 'locked' then raise exception 'Lock not enforced'; end if;
 perform public.discover_secret();
 begin
  perform public.read_secret_reward();
  raise exception 'Discovery alone revealed reward';
 exception when insufficient_privilege then null; end;
end$$;
reset role;
do $$begin
 if not exists(select from public.pin_attempts where user_id='ea300000-0000-4000-8000-000000000002'
  and failures=5 and locked_until=now()+interval '15 minutes')
 then raise exception 'Incorrect lock interval'; end if;
end$$;
update public.pin_attempts set locked_until=now()-interval '1 second'
 where user_id='ea300000-0000-4000-8000-000000000002';
set local role authenticated;
do $$begin
 if public.verify_recipient_pin('2468') is distinct from 'ok' then raise exception 'Lock did not expire'; end if;
end$$;
reset role;
rollback;
select not exists(select from auth.users where id in
 ('ea300000-0000-4000-8000-000000000001','ea300000-0000-4000-8000-000000000002','ea300000-0000-4000-8000-000000000003')) as fixtures_rolled_back;

-- Runs against an initialized Xodó project. Every fixture is rolled back.
begin;
set local lock_timeout='2s';
set local statement_timeout='20s';
do $$begin
 if exists(select from public.user_roles where role='recipient')
  or exists(select from public.recipient_invitations where revoked_at is null and used_at is null)
  or exists(select from public.coupon_requests)
  or exists(select from public.secret_reward)
 then raise exception 'Use an isolated project without invitations, recipient, requests or reward'; end if;
end$$;
insert into auth.users (id,email,email_confirmed_at) values
 ('e1000000-0000-4000-8000-000000000001','xodo-admin@example.invalid',now()),
 ('e1000000-0000-4000-8000-000000000002','xodo-recipient@example.invalid',now()),
 ('e1000000-0000-4000-8000-000000000003','xodo-outsider@example.invalid',now());
insert into public.user_roles (user_id,role) values
 ('e1000000-0000-4000-8000-000000000001','admin');
create temporary table test_invitation (token text) on commit drop;
grant select,insert on test_invitation to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000001',true);
insert into test_invitation select public.issue_recipient_invitation();
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$begin
 if public.redeem_recipient_invitation((select token from test_invitation)) <> 'ok' then
  raise exception 'Recipient could not redeem the invitation';
 end if;
end$$;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000003',true);
do $$begin
 if public.redeem_recipient_invitation((select token from test_invitation)) <> 'unavailable' then
  raise exception 'Used invitation was not rejected';
 end if;
end$$;

set local role anon;
do $$begin
 if has_table_privilege(current_user,'public.coupons','select') then
  raise exception 'Anonymous role can read coupons';
 end if;
 if has_function_privilege(current_user,'public.request_coupon(smallint,timestamptz,uuid)','execute') then
  raise exception 'Anonymous role can request coupons';
 end if;
end$$;

set local role authenticated;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000003',true);
do $$begin
 if (select count(*) from public.coupons) <> 0 then raise exception 'Unlinked user sees coupons'; end if;
 if public.has_xodo_role(null) then raise exception 'Unlinked user has an Xodó role'; end if;
 begin
  perform public.issue_recipient_invitation();
  raise exception 'Unlinked user can issue invitations';
 exception when insufficient_privilege then null;
 end;
end$$;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000001',true);
do $$begin
 if (select count(*) from public.coupons) <> 30 then raise exception 'Admin cannot read the catalog'; end if;
 if not public.has_xodo_role('admin') then raise exception 'Admin role missing'; end if;
end$$;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$begin
 if (select count(*) from public.coupons) <> 30 then raise exception 'Recipient cannot read the catalog'; end if;
 if not public.has_xodo_role('recipient') then raise exception 'Recipient role missing'; end if;
 begin
  perform public.issue_recipient_invitation();
  raise exception 'Recipient can issue invitations';
 exception when insufficient_privilege then null;
 end;
end$$;
reset role;
-- The opening date may not yet have arrived; create a transactional fixture without
-- changing the production clock or bypassing the application's opening rule.
insert into public.coupon_requests(id,coupon_id,recipient_id,scheduled_for,originally_requested_for,status,idempotency_key)
values('e2000000-0000-4000-8000-000000000001',1,'e1000000-0000-4000-8000-000000000002',
 now()+interval '7 days',now()+interval '7 days','requested','e2000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$begin
 begin
  perform public.update_coupon_request('e2000000-0000-4000-8000-000000000001','confirm');
  raise exception 'Recipient can confirm a request';
 exception when insufficient_privilege then null;
 end;
end$$;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000001',true);
do $$begin
 if (public.update_coupon_request('e2000000-0000-4000-8000-000000000001','confirm')).status <> 'confirmed' then
  raise exception 'Admin confirmation failed';
 end if;
end$$;
reset role;
do $$declare
 rid uuid:='e2000000-0000-4000-8000-000000000001';
 expected integer;
begin
 select count(*)*2 into expected from public.user_roles where role in ('admin','recipient');
 if (select count(*) from public.notification_jobs where request_id=rid and status='queued'
  and lead_hours in (2,24) and due_at=scheduled_for-make_interval(hours=>lead_hours))<>expected
 then raise exception 'Missing reminder jobs'; end if;
end$$;

set local role authenticated;
do $$declare
 rid uuid:='e2000000-0000-4000-8000-000000000001';
 admin_id text:='e1000000-0000-4000-8000-000000000001';
 recipient text:='e1000000-0000-4000-8000-000000000002';
 result public.coupon_requests%rowtype;
begin
 perform set_config('request.jwt.claim.sub',admin_id,true);
 begin
  perform public.update_coupon_request(rid,'complete');
  raise exception 'Future appointment completed';
 exception when invalid_parameter_value then null; end;
 perform set_config('request.jwt.claim.sub',recipient,true);
 perform public.update_coupon_request(rid,'propose',now()+interval '9 days');
 begin
  perform public.update_coupon_request(rid,'accept');
  raise exception 'Self-acceptance';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',admin_id,true);
 result:=public.update_coupon_request(rid,'decline');
 if result.status is distinct from 'requested' or result.scheduled_for<>now()+interval '7 days'
 then raise exception 'Decline lost original time'; end if;
 perform public.update_coupon_request(rid,'propose',now()+interval '10 days');
 perform set_config('request.jwt.claim.sub',recipient,true);
 result:=public.update_coupon_request(rid,'accept');
 if result.status is distinct from 'confirmed' or result.scheduled_for<>now()+interval '10 days'
 then raise exception 'Time change failed'; end if;
end$$;
reset role;
do $$begin
 if (select count(*) from public.notification_jobs where request_id='e2000000-0000-4000-8000-000000000001'
  and status='queued' and scheduled_for=now()+interval '10 days')<>(select 2*count(*) from public.user_roles)
 or exists(select from public.notification_jobs where request_id='e2000000-0000-4000-8000-000000000001'
  and status='queued' and scheduled_for<>now()+interval '10 days')
 then raise exception 'Wrong rescheduled reminders'; end if;
end$$;
set local role authenticated;
do $$begin
 if (public.update_coupon_request('e2000000-0000-4000-8000-000000000001','cancel')).status is distinct from 'cancelled'
 then raise exception 'Cancellation failed';end if;
end$$;
reset role;
do $$begin
 if exists(select from public.notification_jobs where request_id='e2000000-0000-4000-8000-000000000001' and status='queued')
 then raise exception 'Cancellation left active reminders';end if;
end$$;

-- Past fixture dates exercise the actual completion RPC without moving the clock.
insert into public.coupon_requests(coupon_id,recipient_id,scheduled_for,originally_requested_for,status,idempotency_key)
select id,'e1000000-0000-4000-8000-000000000002',now()-interval '1 day',now()-interval '1 day','confirmed',gen_random_uuid()
from public.coupons;
set local role authenticated;
do $$declare
 admin_id text:='e1000000-0000-4000-8000-000000000001';
 recipient text:='e1000000-0000-4000-8000-000000000002';
 item record;
begin
 perform set_config('request.jwt.claim.sub',admin_id,true);
 perform public.set_secret_reward('Synthetic test reward');
 for item in select id from public.coupon_requests where recipient_id=recipient::uuid and status='confirmed' loop
  perform public.update_coupon_request(item.id,'complete');
 end loop;
 perform set_config('request.jwt.claim.sub',recipient,true);
 if not exists(select from public.secret_progress() where completed=30 and not discovered and not unlocked)
 then raise exception 'Invalid pre-discovery state'; end if;
 begin
  perform public.read_secret_reward();
  raise exception 'Reward exposed before discovery';
 exception when insufficient_privilege then null; end;
 perform public.discover_secret();
 if public.read_secret_reward() is distinct from 'Synthetic test reward'
 then raise exception 'Both conditions failed to unlock'; end if;
end$$;
reset role;
rollback;
select not exists(select from auth.users where id in ('e1000000-0000-4000-8000-000000000001',
 'e1000000-0000-4000-8000-000000000002','e1000000-0000-4000-8000-000000000003')) as fixtures_rolled_back;

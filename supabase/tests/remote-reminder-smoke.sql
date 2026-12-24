-- The temporary account, appointment, jobs and notifications are rolled back.
begin;
do $$begin
 if exists(select 1 from public.user_roles where role='recipient') then raise exception 'A recipient is already linked; use an isolated test project'; end if;
 if exists(select 1 from public.notification_jobs where status='queued' and due_at<=now()) then raise exception 'Real reminder jobs are due; retry on an isolated project'; end if;
end$$;
insert into auth.users(id,email,email_confirmed_at)
values('e3000000-0000-4000-8000-000000000001','xodo-reminder@example.invalid',now());
insert into public.user_roles(user_id,role) values('e3000000-0000-4000-8000-000000000001','recipient');
insert into public.coupon_requests(id,coupon_id,recipient_id,scheduled_for,originally_requested_for,status,idempotency_key)
values('e3000000-0000-4000-8000-000000000002',1,'e3000000-0000-4000-8000-000000000001',
 now()+interval '25 hours',now()+interval '25 hours','confirmed','e3000000-0000-4000-8000-000000000003');
do $$declare
 rid uuid:='e3000000-0000-4000-8000-000000000002';
 expected integer;
 lead integer;
begin
 select count(*) into expected from public.user_roles where role in ('admin','recipient');
 if expected<2 then raise exception 'Both roles required'; end if;
 if (select count(*) from public.notification_jobs where request_id=rid and status='queued'
     and due_at=scheduled_for-make_interval(hours=>lead_hours))<>expected*2
 then raise exception 'Expected 24h and 2h reminders for both roles'; end if;

 foreach lead in array array[24,2] loop
  -- Advance only the synthetic jobs. The real clock and appointments stay untouched.
  update public.notification_jobs set due_at=now()-interval '1 minute'
  where request_id=rid and lead_hours=lead;
  perform public.deliver_due_reminders(100);
  perform public.deliver_due_reminders(100);
  if exists(
   select 1 from public.notification_jobs j
   left join public.notification_preferences p on p.user_id=j.recipient_id
   where j.request_id=rid and j.lead_hours=lead and
    (j.status<>case when coalesce(p.reminders_enabled,true) then 'sent' else 'cancelled' end
     or (select count(*) from public.notifications n where n.request_id=rid
          and n.recipient_id=j.recipient_id and n.kind='reminder_'||lead::text||'h')
       <>case when coalesce(p.reminders_enabled,true) then 1 else 0 end)
  ) then raise exception 'Wrong reminder count or state at % hours',lead; end if;
  if lead=24 and exists(select from public.notification_jobs where request_id=rid and lead_hours=2 and status<>'queued')
  then raise exception 'Two hour reminders processed early'; end if;
 end loop;
end$$;
rollback;
select not exists(select from public.notification_jobs where request_id='e3000000-0000-4000-8000-000000000002')
 and not exists(select from public.notifications where request_id='e3000000-0000-4000-8000-000000000002')
 and not exists(select from auth.users where id='e3000000-0000-4000-8000-000000000001') as fixtures_rolled_back;

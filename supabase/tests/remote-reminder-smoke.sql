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
 now()+interval '3 hours',now()+interval '3 hours','confirmed','e3000000-0000-4000-8000-000000000003');
update public.notification_jobs set due_at=now()-interval '1 minute'
where request_id='e3000000-0000-4000-8000-000000000002' and lead_hours=2;
do $$declare expected integer; begin
 select count(*) into expected from public.notification_jobs where request_id='e3000000-0000-4000-8000-000000000002';
 if expected<2 then raise exception 'Expected reminder jobs for both people'; end if;
 perform public.deliver_due_reminders(100);
 if (select count(*) from public.notification_jobs where request_id='e3000000-0000-4000-8000-000000000002' and status='sent')<>expected then
  raise exception 'Reminder jobs were not delivered';
 end if;
 if (select count(*) from public.notifications where request_id='e3000000-0000-4000-8000-000000000002' and kind='reminder_2h')<>expected then
  raise exception 'Expected internal notifications were not created';
 end if;
 perform public.deliver_due_reminders(100);
 if (select count(*) from public.notifications where request_id='e3000000-0000-4000-8000-000000000002' and kind='reminder_2h')<>expected then
  raise exception 'Duplicate internal notifications were created';
 end if;
end$$;
rollback;

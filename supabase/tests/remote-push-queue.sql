-- Hosted queue test. No provider calls. Synthetic data is invisible to other transactions.
begin isolation level repeatable read;
set local lock_timeout='2s';
set local statement_timeout='15s';
do $$begin
 if exists(select from public.push_delivery_jobs where status in ('queued','leased'))
 then raise exception 'Active jobs exist. Use an isolated project.'; end if;
end$$;
insert into auth.users(id,email,email_confirmed_at)
 values('eb400000-0000-4000-8000-000000000001','queue-test@example.invalid',now());
insert into public.user_roles(user_id,role)
 values('eb400000-0000-4000-8000-000000000001','admin');
set local role authenticated;
select set_config('request.jwt.claim.sub','eb400000-0000-4000-8000-000000000001',true);
do $$declare
 endpoint text:='https://fcm.googleapis.com/fcm/send/xodo-fixture-'||gen_random_uuid();
begin
 perform public.register_push_subscription(endpoint,repeat('a',87),repeat('b',22));
 perform public.register_push_subscription(endpoint,repeat('a',87),repeat('b',22));
 if not public.owns_push_subscription(endpoint) then raise exception 'Subscription missing'; end if;
 if has_function_privilege(current_user,'public.claim_push_jobs(integer)','execute')
 then raise exception 'Queue is not restricted to service'; end if;
end$$;
reset role;
insert into public.notifications(id,recipient_id,kind) values
 ('eb400000-0000-4000-8000-000000000002','eb400000-0000-4000-8000-000000000001','secret_unlocked');
set local role service_role;
do $$declare
 job record;
begin
 select job_id,lease_id into strict job from public.claim_push_jobs(5);
 if exists(select from public.claim_push_jobs(5)) then raise exception 'Job leased twice'; end if;
 perform public.finish_push_job(job.job_id,job.lease_id,'retry','RATE_LIMIT');
 if exists(select from public.claim_push_jobs(5)) then raise exception 'Immediate retry'; end if;
end$$;
reset role;
do $$begin
 update public.push_delivery_jobs set next_attempt_at=now()
 where notification_id='eb400000-0000-4000-8000-000000000002'
 and status='queued' and attempts=1 and next_attempt_at=now()+interval '1 minute';
 if not found then raise exception 'Backoff not observed'; end if;
end$$;
set local role service_role;
do $$declare
 job record;
begin
 select job_id,lease_id into strict job from public.claim_push_jobs(5);
 perform public.finish_push_job(job.job_id,job.lease_id,'gone','INVALID_ENDPOINT');
end$$;
reset role;
do $$begin
 if exists(select from public.push_subscriptions where user_id='eb400000-0000-4000-8000-000000000001')
 or not exists(select from public.push_delivery_jobs where notification_id='eb400000-0000-4000-8000-000000000002'
   and status='failed' and subscription_id is null and attempts=2 and last_error_code='INVALID_ENDPOINT')
 then raise exception 'Expired subscription was not removed'; end if;
end$$;
rollback;
select not exists(select from auth.users where id='eb400000-0000-4000-8000-000000000001')
 and not exists(select from public.push_delivery_jobs where notification_id='eb400000-0000-4000-8000-000000000002')
 as fixtures_rolled_back;

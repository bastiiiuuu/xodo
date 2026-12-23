-- Outbox only; actual network delivery is implemented by a separate trusted worker.
create table public.push_delivery_jobs (
 id uuid primary key default gen_random_uuid(),
 notification_id uuid not null references public.notifications(id) on delete cascade,
 subscription_id uuid references public.push_subscriptions(id) on delete set null,
 expected_scheduled_for timestamptz,
 status text not null default 'queued' check(status in ('queued','leased','delivered','failed','cancelled')),
 attempts integer not null default 0 check(attempts between 0 and 5),
 next_attempt_at timestamptz not null default now(),
 lease_token uuid,
 lease_until timestamptz,
 last_error_code text check(last_error_code is null or last_error_code in ('TRANSIENT','RATE_LIMIT','INVALID_ENDPOINT','OTHER')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(notification_id,subscription_id),
 check((status='leased' and lease_token is not null and lease_until is not null) or (status<>'leased' and lease_token is null and lease_until is null))
);
create index push_jobs_ready on public.push_delivery_jobs(next_attempt_at) where status='queued';
alter table public.push_delivery_jobs enable row level security;
revoke all on public.push_delivery_jobs from public,anon,authenticated;
grant select on public.push_delivery_jobs to authenticated;
create policy push_jobs_admin_read on public.push_delivery_jobs for select to authenticated using ((select public.has_xodo_role('admin')));

create function public.enqueue_push_notification() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into public.push_delivery_jobs(notification_id,subscription_id,expected_scheduled_for)
 select new.id,s.id,case when new.kind in ('reminder_24h','reminder_2h') then r.scheduled_for else null end
 from public.push_subscriptions s
 join public.notification_preferences p on p.user_id=s.user_id and p.push_enabled
 left join public.coupon_requests r on r.id=new.request_id
 where s.user_id=new.recipient_id
 on conflict(notification_id,subscription_id) do nothing;
 return new;
end $$;
revoke all on function public.enqueue_push_notification() from public,anon,authenticated;
create trigger notification_push_outbox after insert on public.notifications
 for each row execute function public.enqueue_push_notification();

create function public.claim_push_jobs(p_limit integer default 25)
returns table(job_id uuid,lease_id uuid,endpoint text,p256dh text,auth_key text)
language plpgsql security definer set search_path='' as $$
begin
 if p_limit is null or p_limit not between 1 and 100 then raise exception 'invalid batch size' using errcode='22023'; end if;
 -- Leases abandoned by a crashed worker eventually become retryable, up to five attempts.
 update public.push_delivery_jobs set status=case when attempts>=5 then 'failed' else 'queued' end,
   lease_token=null,lease_until=null,updated_at=now(),last_error_code='TRANSIENT'
  where status='leased' and lease_until<=now();
 -- Check opt-out, membership and outdated reminder state immediately before leasing.
 update public.push_delivery_jobs j set status='cancelled',updated_at=now()
 where j.status='queued' and not exists(
  select 1 from public.push_subscriptions s join public.notification_preferences p on p.user_id=s.user_id and p.push_enabled
  join public.user_roles role on role.user_id=s.user_id join public.notifications n on n.id=j.notification_id and n.recipient_id=s.user_id
  left join public.coupon_requests r on r.id=n.request_id
  where s.id=j.subscription_id and (j.expected_scheduled_for is null or
    (r.status='confirmed' and r.scheduled_for=j.expected_scheduled_for and r.scheduled_for>now()))
 );
 return query
 with candidates as (
  select j.id,s.endpoint,s.p256dh,s.auth_key from public.push_delivery_jobs j
   join public.push_subscriptions s on s.id=j.subscription_id
   join public.notification_preferences p on p.user_id=s.user_id and p.push_enabled
   join public.user_roles role on role.user_id=s.user_id
   join public.notifications n on n.id=j.notification_id and n.recipient_id=s.user_id
   left join public.coupon_requests r on r.id=n.request_id
  where j.status='queued' and j.next_attempt_at<=now() and j.attempts<5 and
   (j.expected_scheduled_for is null or (r.status='confirmed' and r.scheduled_for=j.expected_scheduled_for and r.scheduled_for>now()))
  order by j.next_attempt_at,j.id for update of j skip locked limit p_limit
 )
 update public.push_delivery_jobs j set status='leased',attempts=j.attempts+1,lease_token=gen_random_uuid(),
   lease_until=now()+interval '90 seconds',updated_at=now()
 from candidates c where j.id=c.id
 returning j.id,j.lease_token,c.endpoint,c.p256dh,c.auth_key;
end $$;
revoke all on function public.claim_push_jobs(integer) from public,anon,authenticated;
grant execute on function public.claim_push_jobs(integer) to service_role;

create function public.finish_push_job(p_job_id uuid,p_lease_id uuid,p_outcome text,p_error_code text default null) returns void
language plpgsql security definer set search_path='' as $$
declare job public.push_delivery_jobs%rowtype;
begin
 if p_outcome not in ('delivered','retry','gone','permanent') or p_outcome is null or
    (p_error_code is not null and p_error_code not in ('TRANSIENT','RATE_LIMIT','INVALID_ENDPOINT','OTHER')) then
  raise exception 'invalid outcome' using errcode='22023';
 end if;
 select * into job from public.push_delivery_jobs where id=p_job_id for update;
 if not found or job.status<>'leased' or job.lease_token is distinct from p_lease_id or job.lease_until<=now() then
  raise exception 'lease unavailable' using errcode='22023';
 end if;
 if p_outcome='gone' then
  update public.push_delivery_jobs set status='failed',lease_token=null,lease_until=null,
    last_error_code='INVALID_ENDPOINT',updated_at=now() where id=job.id;
  delete from public.push_subscriptions where id=job.subscription_id;
  return;
 end if;
 update public.push_delivery_jobs set
  status=case when p_outcome='delivered' then 'delivered' when p_outcome='permanent' or attempts>=5 then 'failed' else 'queued' end,
  next_attempt_at=case when p_outcome='retry' and attempts<5 then now()+make_interval(mins=>least(60,power(2,attempts-1)::integer)) else next_attempt_at end,
  lease_token=null,lease_until=null,last_error_code=case when p_outcome='delivered' then null else coalesce(p_error_code,'OTHER') end,updated_at=now()
 where id=job.id;
end $$;
revoke all on function public.finish_push_job(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.finish_push_job(uuid,uuid,text,text) to service_role;

create function public.retry_failed_push_job(p_job_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.has_xodo_role('admin') then raise exception 'not authorized' using errcode='42501'; end if;
 update public.push_delivery_jobs set status='queued',attempts=0,next_attempt_at=now(),last_error_code=null,updated_at=now()
 where id=p_job_id and status='failed' and subscription_id is not null;
 if not found then raise exception 'job not found or not failed' using errcode='22023'; end if;
 insert into public.audit_logs(actor_id,action,entity_id) values(auth.uid(),'push.retry',p_job_id::text);
end $$;
revoke all on function public.retry_failed_push_job(uuid) from public,anon;
grant execute on function public.retry_failed_push_job(uuid) to authenticated;

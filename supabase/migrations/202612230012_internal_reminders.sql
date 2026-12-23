-- Internal reminders only. A trusted scheduler must call deliver_due_reminders; no push is sent here.
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in
 ('request','cancelled','confirmed','reschedule_proposed','reschedule_accepted','reschedule_declined','completed','secret_unlocked','reminder_24h','reminder_2h'));

create table public.notification_jobs (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references public.coupon_requests(id) on delete cascade,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 scheduled_for timestamptz not null,
 lead_hours integer not null check(lead_hours in (24,2)),
 due_at timestamptz not null,
 status text not null default 'queued' check(status in ('queued','sent','cancelled')),
 created_at timestamptz not null default now(),
 sent_at timestamptz,
 unique(request_id,recipient_id,scheduled_for,lead_hours)
);
create index notification_jobs_due on public.notification_jobs(due_at) where status='queued';
alter table public.notification_jobs enable row level security;
revoke all on public.notification_jobs from public,anon,authenticated;
grant select on public.notification_jobs to authenticated;
create policy admin_jobs_read on public.notification_jobs for select to authenticated using ((select public.has_xodo_role('admin')));

create table public.notification_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 reminders_enabled boolean not null default true
);
alter table public.notification_preferences enable row level security;
revoke all on public.notification_preferences from public,anon,authenticated;
create function public.get_reminder_preference() returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode='42501'; end if;
 return coalesce((select reminders_enabled from public.notification_preferences where user_id=auth.uid()),true);
end $$;
create function public.set_reminder_preference(p_enabled boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode='42501'; end if;
 if p_enabled is null then raise exception 'invalid preference' using errcode='22023'; end if;
 insert into public.notification_preferences(user_id,reminders_enabled) values(auth.uid(),p_enabled)
  on conflict(user_id) do update set reminders_enabled=excluded.reminders_enabled;
end $$;
revoke all on function public.get_reminder_preference(),public.set_reminder_preference(boolean) from public,anon;
grant execute on function public.get_reminder_preference(),public.set_reminder_preference(boolean) to authenticated;

create function public.sync_reminder_jobs() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and old.status=new.status and old.scheduled_for=new.scheduled_for then return new; end if;
 update public.notification_jobs set status='cancelled' where request_id=new.id and status='queued';
 if new.status='confirmed' then
  insert into public.notification_jobs(request_id,recipient_id,scheduled_for,lead_hours,due_at)
  select new.id,roles.user_id,new.scheduled_for,leads.hours,new.scheduled_for-make_interval(hours=>leads.hours)
  from public.user_roles roles cross join (values(24),(2)) as leads(hours)
  where (roles.role='admin' or roles.user_id=new.recipient_id) and new.scheduled_for-make_interval(hours=>leads.hours)>now()
  on conflict(request_id,recipient_id,scheduled_for,lead_hours) do update set status='queued'
   where public.notification_jobs.status='cancelled' and public.notification_jobs.due_at>now();
 end if;
 return new;
end $$;
revoke all on function public.sync_reminder_jobs() from public,anon,authenticated;
create trigger sync_reminders after insert or update of status,scheduled_for on public.coupon_requests
 for each row execute function public.sync_reminder_jobs();

-- Backfill already confirmed future appointments when this migration is applied.
insert into public.notification_jobs(request_id,recipient_id,scheduled_for,lead_hours,due_at)
select r.id,roles.user_id,r.scheduled_for,leads.hours,r.scheduled_for-make_interval(hours=>leads.hours)
from public.coupon_requests r join public.user_roles roles on roles.role='admin' or roles.user_id=r.recipient_id
cross join (values(24),(2)) as leads(hours)
where r.status='confirmed' and r.scheduled_for-make_interval(hours=>leads.hours)>now()
on conflict do nothing;

create function public.deliver_due_reminders(p_batch_size integer default 100) returns integer
language plpgsql security definer set search_path='' as $$
declare candidate record; job public.notification_jobs%rowtype; request_row public.coupon_requests%rowtype; processed integer:=0;
begin
 if p_batch_size is null or p_batch_size not between 1 and 500 then raise exception 'invalid batch size' using errcode='22023'; end if;
 -- Lock request before jobs, matching the write path and avoiding a stale reminder during rescheduling.
 for candidate in select distinct request_id from public.notification_jobs where status='queued' and due_at<=now() limit p_batch_size loop
  select * into request_row from public.coupon_requests where id=candidate.request_id for update skip locked;
  if not found then continue; end if;
  for job in select * from public.notification_jobs where request_id=request_row.id and status='queued' and due_at<=now()
             order by due_at,id for update skip locked loop
   if processed>=p_batch_size then return processed; end if;
   if request_row.status='confirmed' and request_row.scheduled_for=job.scheduled_for and job.scheduled_for>now()
      and exists(select 1 from public.user_roles r where r.user_id=job.recipient_id and (r.role='admin' or r.user_id=request_row.recipient_id))
      and coalesce((select reminders_enabled from public.notification_preferences p where p.user_id=job.recipient_id),true) then
    insert into public.notifications(recipient_id,request_id,kind)
      values(job.recipient_id,job.request_id,case job.lead_hours when 24 then 'reminder_24h' else 'reminder_2h' end);
    update public.notification_jobs set status='sent',sent_at=now() where id=job.id;
   else
    update public.notification_jobs set status='cancelled' where id=job.id;
   end if;
   processed:=processed+1;
  end loop;
 end loop;
 return processed;
end $$;
revoke all on function public.deliver_due_reminders(integer) from public,anon,authenticated;
grant execute on function public.deliver_due_reminders(integer) to service_role;

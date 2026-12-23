-- Proposals remain separate from the agreed time until the other person accepts.
alter table public.coupon_requests
  add column proposed_for timestamptz,
  add column proposed_by uuid references auth.users(id),
  add constraint proposal_fields_together check ((proposed_for is null) = (proposed_by is null));

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null references public.coupon_requests(id) on delete cascade,
  kind text not null check (kind in ('request','cancelled','confirmed','reschedule_proposed','reschedule_accepted','reschedule_declined','completed')),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user_time on public.notifications(recipient_id, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
grant select on public.notifications to authenticated;
create policy own_notifications on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()) and (select public.has_xodo_role(null)));

-- A notification is part of the same transaction as its state change.
create function public.notify_request_change(p_request public.coupon_requests, p_actor uuid, p_kind text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications(recipient_id, request_id, kind)
  select r.user_id, p_request.id, p_kind from public.user_roles r
  where r.user_id <> p_actor and (r.role = 'admin' or r.user_id = p_request.recipient_id)
$$;
revoke all on function public.notify_request_change(public.coupon_requests,uuid,text) from public, anon, authenticated;

create function public.notify_new_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.notify_request_change(new, new.recipient_id, 'request');
  return new;
end $$;
revoke all on function public.notify_new_request() from public, anon, authenticated;
create trigger notify_new_request after insert on public.coupon_requests
  for each row execute function public.notify_new_request();

create function public.mark_notification_read(p_notification_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.notifications set read_at = coalesce(read_at, now())
    where id = p_notification_id and recipient_id = auth.uid();
  if not found then raise exception 'notification not found' using errcode = '22023'; end if;
end $$;
revoke all on function public.mark_notification_read(uuid) from public, anon;
grant execute on function public.mark_notification_read(uuid) to authenticated;

create or replace function public.update_coupon_request(p_request_id uuid, p_action text, p_scheduled_for timestamptz default null)
returns public.coupon_requests language plpgsql security definer set search_path = '' as $$
declare r public.coupon_requests%rowtype; c public.coupons%rowtype; actor uuid := auth.uid(); event_kind text;
begin
  if actor is null or not public.has_xodo_role(null) then raise exception 'not authorized' using errcode = '42501'; end if;
  select * into r from public.coupon_requests where id = p_request_id;
  if not found then raise exception 'request not found' using errcode = '22023'; end if;
  select * into c from public.coupons where id = r.coupon_id for update;
  select * into r from public.coupon_requests where id = p_request_id for update;
  if not (public.has_xodo_role('admin') or (public.has_xodo_role('recipient') and r.recipient_id = actor)) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if r.status not in ('requested','confirmed','rescheduled') then raise exception 'request is closed' using errcode = '22023'; end if;
  if p_action = 'cancel' then
    update public.coupon_requests set status = 'cancelled', proposed_for = null, proposed_by = null, updated_at = now() where id = r.id returning * into r;
    event_kind := 'cancelled';
  elsif p_action = 'confirm' and public.has_xodo_role('admin') and r.status = 'requested' and r.proposed_for is null then
    update public.coupon_requests set status = 'confirmed', updated_at = now() where id = r.id returning * into r;
    event_kind := 'confirmed';
  elsif p_action = 'propose' then
    if p_scheduled_for is null or p_scheduled_for <= now() then raise exception 'invalid date' using errcode = '22023'; end if;
    if r.proposed_by is not null and r.proposed_by <> actor then raise exception 'respond to the pending proposal first' using errcode = '22023'; end if;
    if r.proposed_for = p_scheduled_for and r.proposed_by = actor then return r; end if;
    update public.coupon_requests set status = 'rescheduled', proposed_for = p_scheduled_for, proposed_by = actor, updated_at = now() where id = r.id returning * into r;
    event_kind := 'reschedule_proposed';
  elsif p_action = 'accept' and r.proposed_by is not null and r.proposed_by <> actor then
    if r.proposed_for <= now() then raise exception 'proposed date has passed' using errcode = '22023'; end if;
    update public.coupon_requests set status = 'confirmed', scheduled_for = proposed_for, proposed_for = null, proposed_by = null, updated_at = now() where id = r.id returning * into r;
    event_kind := 'reschedule_accepted';
  elsif p_action = 'decline' and r.proposed_by is not null and r.proposed_by <> actor then
    -- A declined proposal needs renewed confirmation of the original time.
    update public.coupon_requests set status = 'requested', proposed_for = null, proposed_by = null, updated_at = now() where id = r.id returning * into r;
    event_kind := 'reschedule_declined';
  elsif p_action = 'complete' and public.has_xodo_role('admin') and r.status = 'confirmed' and r.proposed_for is null then
    if r.scheduled_for > now() then raise exception 'experience is in the future' using errcode = '22023'; end if;
    update public.coupon_requests set status = 'completed', updated_at = now() where id = r.id returning * into r;
    insert into public.coupon_completions(coupon_id, first_request_id) values(r.coupon_id, r.id) on conflict (coupon_id) do nothing;
    event_kind := 'completed';
  else raise exception 'action not allowed' using errcode = '42501';
  end if;
  perform public.notify_request_change(r, actor, event_kind);
  return r;
end $$;
revoke all on function public.update_coupon_request(uuid,text,timestamptz) from public, anon;
grant execute on function public.update_coupon_request(uuid,text,timestamptz) to authenticated;

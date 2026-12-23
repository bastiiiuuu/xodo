-- Núcleo de solicitudes. Aplicar solo tras revisar y probar en un proyecto controlado.
-- El alta de roles se hace exclusivamente por un operador privilegiado, nunca desde el cliente.
create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'recipient')),
  created_at timestamptz not null default now()
);
create unique index one_recipient on public.user_roles(role) where role = 'recipient';

create table public.coupons (
  id smallint primary key check (id between 1 and 30),
  name text not null check (char_length(name) between 1 and 120),
  experience text not null check (char_length(experience) between 1 and 500),
  category text not null check (char_length(category) between 1 and 80),
  notice_hours integer not null check (notice_hours between 0 and 8760),
  unlimited boolean not null default false,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.coupon_requests (
  id uuid primary key default gen_random_uuid(),
  coupon_id smallint not null references public.coupons(id),
  recipient_id uuid not null references auth.users(id),
  requested_at timestamptz not null default now(),
  scheduled_for timestamptz not null,
  originally_requested_for timestamptz not null,
  status text not null default 'requested' check (status in ('requested','confirmed','rescheduled','cancelled','completed')),
  idempotency_key uuid not null,
  updated_at timestamptz not null default now(),
  unique(recipient_id, idempotency_key)
);
create unique index one_open_request_per_coupon on public.coupon_requests(coupon_id)
  where status in ('requested', 'confirmed', 'rescheduled');
create index requests_recipient_time on public.coupon_requests(recipient_id, scheduled_for);

create table public.coupon_completions (
  coupon_id smallint primary key references public.coupons(id),
  first_request_id uuid not null unique references public.coupon_requests(id),
  completed_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;
alter table public.coupons enable row level security;
alter table public.coupon_requests enable row level security;
alter table public.coupon_completions enable row level security;
revoke all on public.user_roles, public.coupons, public.coupon_requests, public.coupon_completions from public, anon, authenticated;
grant select on public.user_roles, public.coupons, public.coupon_requests, public.coupon_completions to authenticated;

-- Functions are security definer to read the private role table without recursive RLS.
create function public.has_xodo_role(required_role text default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.user_roles r where r.user_id = (select auth.uid())
    and (required_role is null or r.role = required_role))
$$;
revoke all on function public.has_xodo_role(text) from public, anon;
grant execute on function public.has_xodo_role(text) to authenticated;

create policy own_role on public.user_roles for select to authenticated using (user_id = (select auth.uid()));
create policy member_coupons on public.coupons for select to authenticated using ((select public.has_xodo_role(null)) and active);
create policy member_requests on public.coupon_requests for select to authenticated using (
  (select public.has_xodo_role('admin')) or (recipient_id = (select auth.uid()) and (select public.has_xodo_role('recipient')))
);
create policy member_completions on public.coupon_completions for select to authenticated using ((select public.has_xodo_role(null)));

create function public.request_coupon(p_coupon_id smallint, p_scheduled_for timestamptz, p_idempotency_key uuid)
returns public.coupon_requests language plpgsql security definer set search_path = '' as $$
declare c public.coupons%rowtype; existing public.coupon_requests%rowtype; result public.coupon_requests%rowtype;
begin
  if not public.has_xodo_role('recipient') then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_idempotency_key is null or p_scheduled_for is null then raise exception 'missing input' using errcode = '22023'; end if;
  -- Serializes all state changes for a coupon, including simultaneous submissions.
  select * into c from public.coupons where id = p_coupon_id for update;
  if not found or not c.active then raise exception 'coupon unavailable' using errcode = '22023'; end if;
  select * into existing from public.coupon_requests where recipient_id = auth.uid() and idempotency_key = p_idempotency_key;
  if found then
    if existing.coupon_id <> p_coupon_id or existing.originally_requested_for <> p_scheduled_for then
      raise exception 'idempotency key already used with different input' using errcode = '22023';
    end if;
    return existing;
  end if;
  if now() < ('2027-01-01 00:00:00'::timestamp at time zone 'America/Santiago') then
    raise exception 'coupons are not yet available' using errcode = '22023';
  end if;
  if p_scheduled_for < now() + make_interval(hours => c.notice_hours) or p_scheduled_for < now() then
    raise exception 'insufficient notice or date in the past' using errcode = '22023';
  end if;
  if not c.unlimited and exists(select 1 from public.coupon_completions where coupon_id = c.id) then
    raise exception 'coupon already completed' using errcode = '22023';
  end if;
  if exists(select 1 from public.coupon_requests where coupon_id = c.id and status in ('requested','confirmed','rescheduled')) then
    raise exception 'coupon already has an open request' using errcode = '23505';
  end if;
  insert into public.coupon_requests(coupon_id, recipient_id, scheduled_for, originally_requested_for, idempotency_key)
    values(c.id, auth.uid(), p_scheduled_for, p_scheduled_for, p_idempotency_key) returning * into result;
  return result;
end $$;
revoke all on function public.request_coupon(smallint,timestamptz,uuid) from public, anon;
grant execute on function public.request_coupon(smallint,timestamptz,uuid) to authenticated;

create function public.update_coupon_request(p_request_id uuid, p_action text, p_scheduled_for timestamptz default null)
returns public.coupon_requests language plpgsql security definer set search_path = '' as $$
declare r public.coupon_requests%rowtype; c public.coupons%rowtype; actor uuid := auth.uid();
begin
  if actor is null or not public.has_xodo_role(null) then raise exception 'not authorized' using errcode = '42501'; end if;
  -- Match the request path's lock order: coupon, then request.
  select * into r from public.coupon_requests where id = p_request_id;
  if not found then raise exception 'request not found' using errcode = '22023'; end if;
  select * into c from public.coupons where id = r.coupon_id for update;
  select * into r from public.coupon_requests where id = p_request_id for update;
  if r.status not in ('requested','confirmed','rescheduled') then raise exception 'request is closed' using errcode = '22023'; end if;
  if p_action = 'cancel' and (public.has_xodo_role('admin') or (public.has_xodo_role('recipient') and r.recipient_id = actor)) then
    update public.coupon_requests set status = 'cancelled', updated_at = now() where id = r.id returning * into r;
  elsif p_action = 'confirm' and public.has_xodo_role('admin') and r.status in ('requested','rescheduled') then
    update public.coupon_requests set status = 'confirmed', updated_at = now() where id = r.id returning * into r;
  elsif p_action = 'reschedule' and public.has_xodo_role('admin') then
    if p_scheduled_for is null or p_scheduled_for <= now() then raise exception 'invalid date' using errcode = '22023'; end if;
    update public.coupon_requests set status = 'rescheduled', scheduled_for = p_scheduled_for, updated_at = now() where id = r.id returning * into r;
  elsif p_action = 'complete' and public.has_xodo_role('admin') and r.status = 'confirmed' then
    update public.coupon_requests set status = 'completed', updated_at = now() where id = r.id returning * into r;
    insert into public.coupon_completions(coupon_id, first_request_id) values(r.coupon_id, r.id) on conflict (coupon_id) do nothing;
  else raise exception 'action not allowed' using errcode = '42501';
  end if;
  return r;
end $$;
revoke all on function public.update_coupon_request(uuid,text,timestamptz) from public, anon;
grant execute on function public.update_coupon_request(uuid,text,timestamptz) to authenticated;

-- The final experience is stored only in the database, never in the static bundle.
create table public.secret_reward (
  singleton boolean primary key default true check (singleton),
  content text not null check (char_length(content) between 1 and 12000),
  updated_at timestamptz not null default now()
);
create table public.secret_discoveries (
  recipient_id uuid primary key references auth.users(id) on delete cascade,
  discovered_at timestamptz not null default now()
);
create table public.secret_unlocks (
  recipient_id uuid primary key references auth.users(id) on delete cascade,
  unlocked_at timestamptz not null default now()
);
alter table public.secret_reward enable row level security;
alter table public.secret_discoveries enable row level security;
alter table public.secret_unlocks enable row level security;
revoke all on public.secret_reward, public.secret_discoveries, public.secret_unlocks from public, anon, authenticated;

alter table public.notifications alter column request_id drop not null;
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in
  ('request','cancelled','confirmed','reschedule_proposed','reschedule_accepted','reschedule_declined','completed','secret_unlocked'));
alter table public.notifications add constraint notification_request_consistency check
  ((kind = 'secret_unlocked' and request_id is null) or (kind <> 'secret_unlocked' and request_id is not null));

-- Lock the recipient role row before testing the two conditions. This serializes
-- a simultaneous discovery and final completion, ensuring notification is not lost.
create function public.try_unlock_secret(p_recipient uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare completed_count integer; inserted boolean;
begin
  perform 1 from public.user_roles where user_id = p_recipient and role = 'recipient' for update;
  if not found then return false; end if;
  select count(*) into completed_count from public.coupon_completions cc
    join public.coupon_requests cr on cr.id = cc.first_request_id
    where cr.recipient_id = p_recipient and cr.status = 'completed';
  if completed_count <> 30 or not exists(select 1 from public.secret_discoveries where recipient_id = p_recipient) then return false; end if;
  insert into public.secret_unlocks(recipient_id) values (p_recipient) on conflict do nothing;
  inserted := found;
  if inserted then
    insert into public.notifications(recipient_id, request_id, kind)
      select user_id, null, 'secret_unlocked' from public.user_roles where role = 'admin';
  end if;
  return true;
end $$;
revoke all on function public.try_unlock_secret(uuid) from public, anon, authenticated;

create function public.check_secret_on_completion() returns trigger
language plpgsql security definer set search_path = '' as $$
declare recipient uuid;
begin
  select recipient_id into recipient from public.coupon_requests where id = new.first_request_id;
  perform public.try_unlock_secret(recipient);
  return new;
end $$;
revoke all on function public.check_secret_on_completion() from public, anon, authenticated;
create trigger unlock_secret_on_completion after insert on public.coupon_completions
  for each row execute function public.check_secret_on_completion();

create function public.discover_secret() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_xodo_role('recipient') then raise exception 'not authorized' using errcode = '42501'; end if;
  insert into public.secret_discoveries(recipient_id) values(auth.uid()) on conflict do nothing;
  perform public.try_unlock_secret(auth.uid());
end $$;
revoke all on function public.discover_secret() from public, anon;
grant execute on function public.discover_secret() to authenticated;

create function public.secret_progress() returns table(discovered boolean, completed integer, unlocked boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_xodo_role('recipient') then raise exception 'not authorized' using errcode = '42501'; end if;
  return query select
    exists(select 1 from public.secret_discoveries d where d.recipient_id = auth.uid()),
    (select count(*)::integer from public.coupon_completions cc join public.coupon_requests cr on cr.id = cc.first_request_id where cr.recipient_id = auth.uid() and cr.status = 'completed'),
    exists(select 1 from public.secret_unlocks u where u.recipient_id = auth.uid());
end $$;
revoke all on function public.secret_progress() from public, anon;
grant execute on function public.secret_progress() to authenticated;

create function public.set_secret_reward(p_content text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_xodo_role('admin') then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_content is null or char_length(btrim(p_content)) = 0 or char_length(p_content) > 12000 then
    raise exception 'invalid content' using errcode = '22023';
  end if;
  insert into public.secret_reward(singleton, content) values(true, p_content)
    on conflict(singleton) do update set content = excluded.content, updated_at = now();
end $$;
revoke all on function public.set_secret_reward(text) from public, anon;
grant execute on function public.set_secret_reward(text) to authenticated;

create function public.read_secret_reward() returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_xodo_role('admin') and not (public.has_xodo_role('recipient') and
      exists(select 1 from public.secret_unlocks where recipient_id = auth.uid()) and
      exists(select 1 from public.secret_discoveries where recipient_id = auth.uid()) and
      (select count(*) from public.coupon_completions cc join public.coupon_requests cr on cr.id = cc.first_request_id where cr.recipient_id = auth.uid() and cr.status = 'completed') = 30)
  then raise exception 'not authorized' using errcode = '42501'; end if;
  return (select content from public.secret_reward where singleton);
end $$;
revoke all on function public.read_secret_reward() from public, anon;
grant execute on function public.read_secret_reward() to authenticated;

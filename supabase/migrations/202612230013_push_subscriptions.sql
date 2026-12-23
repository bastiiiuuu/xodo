-- Browser subscriptions are credentials: never expose them through table reads.
alter table public.notification_preferences add column push_enabled boolean not null default false;
create table public.push_subscriptions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null unique check(char_length(endpoint) between 20 and 2048),
 p256dh text not null check(p256dh ~ '^[A-Za-z0-9_-]{87}$'),
 auth_key text not null check(auth_key ~ '^[A-Za-z0-9_-]{22}$'),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public,anon,authenticated;

create function public.register_push_subscription(p_endpoint text,p_p256dh text,p_auth text) returns void
language plpgsql security definer set search_path='' as $$
declare existing public.push_subscriptions%rowtype; actor uuid:=auth.uid();
begin
 if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode='42501'; end if;
 -- Restrict delivery endpoints to known push providers; reject ports, credentials and non-HTTPS URLs.
 if p_endpoint is null or char_length(p_endpoint)>2048 or p_endpoint !~ '^https://(fcm[.]googleapis[.]com|updates[.]push[.]services[.]mozilla[.]com|([a-z0-9-]+[.])+push[.]apple[.]com)/[!-~]+$'
   or p_p256dh is null or p_p256dh !~ '^[A-Za-z0-9_-]{87}$' or p_auth is null or p_auth !~ '^[A-Za-z0-9_-]{22}$' then
   raise exception 'invalid subscription' using errcode='22023';
 end if;
 -- Serialize same-account registrations so the per-user limit cannot be raced.
 perform 1 from public.user_roles where user_id=actor for update;
 select * into existing from public.push_subscriptions where endpoint=p_endpoint for update;
 if found and existing.user_id<>actor then raise exception 'subscription unavailable' using errcode='42501'; end if;
 if existing.id is null and (select count(*) from public.push_subscriptions where user_id=actor)>=20 then
  raise exception 'subscription limit reached' using errcode='22023';
 end if;
 insert into public.push_subscriptions(user_id,endpoint,p256dh,auth_key) values(actor,p_endpoint,p_p256dh,p_auth)
 on conflict(endpoint) do update set p256dh=excluded.p256dh,auth_key=excluded.auth_key,updated_at=now()
  where public.push_subscriptions.user_id=actor;
 if not found then raise exception 'subscription unavailable' using errcode='42501'; end if;
 insert into public.notification_preferences(user_id,push_enabled) values(actor,true)
 on conflict(user_id) do update set push_enabled=true;
end $$;
revoke all on function public.register_push_subscription(text,text,text) from public,anon;
grant execute on function public.register_push_subscription(text,text,text) to authenticated;

create function public.owns_push_subscription(p_endpoint text) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode='42501'; end if;
 return exists(select 1 from public.push_subscriptions where user_id=auth.uid() and endpoint=p_endpoint);
end $$;
revoke all on function public.owns_push_subscription(text) from public,anon;
grant execute on function public.owns_push_subscription(text) to authenticated;

create function public.remove_push_subscription(p_endpoint text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode='42501'; end if;
 perform 1 from public.user_roles where user_id=actor for update;
 delete from public.push_subscriptions where user_id=actor and endpoint=p_endpoint;
 if not exists(select 1 from public.push_subscriptions where user_id=actor) then
  insert into public.notification_preferences(user_id,push_enabled) values(actor,false)
  on conflict(user_id) do update set push_enabled=false;
 end if;
end $$;
revoke all on function public.remove_push_subscription(text) from public,anon;
grant execute on function public.remove_push_subscription(text) to authenticated;

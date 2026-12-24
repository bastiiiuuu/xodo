create or replace function public.register_push_subscription(p_endpoint text,p_p256dh text,p_auth text) returns void
language plpgsql security definer set search_path='' as $$
declare existing public.push_subscriptions%rowtype; actor uuid:=auth.uid();
begin
 if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode='42501'; end if;
 -- Restrict delivery endpoints to known push providers; reject ports, credentials and non-HTTPS URLs.
 if p_endpoint is null or char_length(p_endpoint)>2048 or p_endpoint !~ '^https://(fcm[.]googleapis[.]com|[a-z0-9-]+[.]notify[.]windows[.]com|updates[.]push[.]services[.]mozilla[.]com|([a-z0-9-]+[.])+push[.]apple[.]com)/[!-~]+$'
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

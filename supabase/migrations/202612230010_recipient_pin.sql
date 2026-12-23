-- The PIN is an extra interaction after real authentication; it is NOT an authorization boundary.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
do $$ begin
 if not exists(select 1 from pg_extension e join pg_namespace n on n.oid=e.extnamespace where e.extname='pgcrypto' and n.nspname='extensions') then
  raise exception 'pgcrypto must be installed in the extensions schema; review project setup';
 end if;
end $$;
create table public.recipient_pin (
 singleton boolean primary key default true check(singleton),
 pin_hash text not null,
 updated_at timestamptz not null default now()
);
create table public.pin_attempts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 failures integer not null default 0 check(failures between 0 and 5),
 locked_until timestamptz
);
alter table public.recipient_pin enable row level security;
alter table public.pin_attempts enable row level security;
revoke all on public.recipient_pin, public.pin_attempts from public,anon,authenticated;

create function public.set_recipient_pin(p_pin text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.has_xodo_role('admin') then raise exception 'not authorized' using errcode='42501'; end if;
 if p_pin is null or p_pin !~ '^[0-9]{4}$' then raise exception 'invalid format' using errcode='22023'; end if;
 insert into public.recipient_pin(singleton,pin_hash) values(true,extensions.crypt(p_pin,extensions.gen_salt('bf',10)))
 on conflict(singleton) do update set pin_hash=excluded.pin_hash,updated_at=now();
 -- A deliberate administrator reset also clears outstanding lockouts.
 delete from public.pin_attempts;
 insert into public.audit_logs(actor_id,action,entity_id) values(auth.uid(),'pin.changed','recipient');
end $$;
revoke all on function public.set_recipient_pin(text) from public,anon;
grant execute on function public.set_recipient_pin(text) to authenticated;

create function public.verify_recipient_pin(p_pin text) returns text
language plpgsql security definer set search_path='' as $$
declare state public.pin_attempts%rowtype; stored_hash text; actor uuid:=auth.uid();
begin
 if not public.has_xodo_role('recipient') then raise exception 'not authorized' using errcode='42501'; end if;
 insert into public.pin_attempts(user_id) values(actor) on conflict do nothing;
 select * into state from public.pin_attempts where user_id=actor for update;
 if state.locked_until is not null and state.locked_until>now() then return 'locked'; end if;
 if state.locked_until is not null then
  update public.pin_attempts set failures=0,locked_until=null where user_id=actor;
  state.failures:=0;
 end if;
 select pin_hash into stored_hash from public.recipient_pin where singleton;
 if stored_hash is null then return 'not_configured'; end if;
 if p_pin is not null and p_pin ~ '^[0-9]{4}$' and extensions.crypt(p_pin,stored_hash)=stored_hash then
  update public.pin_attempts set failures=0,locked_until=null where user_id=actor;
  return 'ok';
 end if;
 state.failures:=state.failures+1;
 if state.failures>=5 then
  update public.pin_attempts set failures=5,locked_until=now()+interval '15 minutes' where user_id=actor;
  return 'locked';
 end if;
 update public.pin_attempts set failures=state.failures where user_id=actor;
 return 'invalid';
end $$;
revoke all on function public.verify_recipient_pin(text) from public,anon;
grant execute on function public.verify_recipient_pin(text) to authenticated;

-- One-off release for the live gift. No invitation identifiers or user data.
begin;
create or replace function public.xodo_opening_delay() returns integer
language sql volatile security invoker set search_path='' as $$
 select greatest(0,ceil(extract(epoch from (timestamptz '2026-12-24 23:00 America/Santiago'-clock_timestamp()))))::integer;
$$;
revoke all on function public.xodo_opening_delay() from public;
grant execute on function public.xodo_opening_delay() to anon,authenticated,service_role;
create or replace function xodo_ops.check_opening() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if old.used_at is null and new.used_at is not null and public.xodo_opening_delay()>0 then
   raise exception 'Invitation not open yet' using errcode='42501';
 end if;
 return new;
end $$;
create or replace trigger xodo_opening before update of used_at on public.recipient_invitations
 for each row execute function xodo_ops.check_opening();
commit;

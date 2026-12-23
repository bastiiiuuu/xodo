-- Supabase enables safeupdate, which requires an explicit predicate for DELETE.
create or replace function public.set_recipient_pin(p_pin text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.has_xodo_role('admin') then raise exception 'not authorized' using errcode='42501'; end if;
 if p_pin is null or p_pin !~ '^[0-9]{4}$' then raise exception 'invalid format' using errcode='22023'; end if;
 insert into public.recipient_pin(singleton,pin_hash) values(true,extensions.crypt(p_pin,extensions.gen_salt('bf',10)))
 on conflict(singleton) do update set pin_hash=excluded.pin_hash,updated_at=now();
 delete from public.pin_attempts where user_id is not null;
 insert into public.audit_logs(actor_id,action,entity_id) values(auth.uid(),'pin.changed','recipient');
end $$;
revoke all on function public.set_recipient_pin(text) from public,anon;
grant execute on function public.set_recipient_pin(text) to authenticated;

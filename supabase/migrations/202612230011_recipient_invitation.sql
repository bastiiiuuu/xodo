-- Link only an already authenticated, email-confirmed account. No email is sent.
create table public.recipient_invitations (
 id uuid primary key default gen_random_uuid(),
 token_digest bytea not null unique,
 issued_by uuid not null references auth.users(id),
 expires_at timestamptz not null,
 used_at timestamptz,
 used_by uuid references auth.users(id),
 revoked_at timestamptz
);
create table public.invitation_attempts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 failures integer not null default 0 check(failures between 0 and 5),
 locked_until timestamptz
);
alter table public.recipient_invitations enable row level security;
alter table public.invitation_attempts enable row level security;
revoke all on public.recipient_invitations,public.invitation_attempts from public,anon,authenticated;

create function public.issue_recipient_invitation() returns text
language plpgsql security definer set search_path='' as $$
declare raw_token text;
begin
 if not public.has_xodo_role('admin') then raise exception 'not authorized' using errcode='42501'; end if;
 -- Serialize issuance and block replacing an already linked recipient.
 perform pg_advisory_xact_lock(6180523);
 if exists(select 1 from public.user_roles where role='recipient') then raise exception 'recipient already linked' using errcode='22023'; end if;
 update public.recipient_invitations set revoked_at=now() where used_at is null and revoked_at is null;
 raw_token:=encode(extensions.gen_random_bytes(32),'hex');
 insert into public.recipient_invitations(token_digest,issued_by,expires_at)
  values(extensions.digest(raw_token,'sha256'),auth.uid(),now()+interval '24 hours');
 insert into public.audit_logs(actor_id,action,entity_id) values(auth.uid(),'invitation.issued','recipient');
 return raw_token;
end $$;
revoke all on function public.issue_recipient_invitation() from public,anon;
grant execute on function public.issue_recipient_invitation() to authenticated;

create function public.redeem_recipient_invitation(p_token text) returns text
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); attempts public.invitation_attempts%rowtype; invitation public.recipient_invitations%rowtype;
begin
 if actor is null or not exists(select 1 from auth.users where id=actor and email_confirmed_at is not null) then
  raise exception 'confirmed account required' using errcode='42501';
 end if;
 insert into public.invitation_attempts(user_id) values(actor) on conflict do nothing;
 select * into attempts from public.invitation_attempts where user_id=actor for update;
 if attempts.locked_until is not null and attempts.locked_until>now() then return 'locked'; end if;
 if attempts.locked_until is not null then
  update public.invitation_attempts set failures=0,locked_until=null where user_id=actor;attempts.failures:=0;
 end if;
 -- Same lock order as issuance; only one account can claim a recipient role.
 perform pg_advisory_xact_lock(6180523);
 if exists(select 1 from public.user_roles where user_id=actor or role='recipient') then return 'unavailable'; end if;
 if p_token is not null and p_token ~ '^[0-9a-f]{64}$' then
  select * into invitation from public.recipient_invitations where token_digest=extensions.digest(p_token,'sha256') for update;
 end if;
 if invitation.id is null or invitation.used_at is not null or invitation.revoked_at is not null or invitation.expires_at<=now() then
  attempts.failures:=attempts.failures+1;
  if attempts.failures>=5 then
   update public.invitation_attempts set failures=5,locked_until=now()+interval '15 minutes' where user_id=actor;return 'locked';
  end if;
  update public.invitation_attempts set failures=attempts.failures where user_id=actor;return 'invalid';
 end if;
 insert into public.user_roles(user_id,role) values(actor,'recipient');
 update public.recipient_invitations set used_at=now(),used_by=actor where id=invitation.id;
 update public.invitation_attempts set failures=0,locked_until=null where user_id=actor;
 insert into public.audit_logs(actor_id,action,entity_id) values(actor,'invitation.redeemed','recipient');
 return 'ok';
end $$;
revoke all on function public.redeem_recipient_invitation(text) from public,anon;
grant execute on function public.redeem_recipient_invitation(text) to authenticated;

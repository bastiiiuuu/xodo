-- Runs against an initialized Xodó project. Every fixture is rolled back.
begin;
insert into auth.users (id,email,email_confirmed_at) values
 ('e1000000-0000-4000-8000-000000000001','xodo-admin@example.invalid',now()),
 ('e1000000-0000-4000-8000-000000000002','xodo-recipient@example.invalid',now()),
 ('e1000000-0000-4000-8000-000000000003','xodo-outsider@example.invalid',now());
insert into public.user_roles (user_id,role) values
 ('e1000000-0000-4000-8000-000000000001','admin'),
 ('e1000000-0000-4000-8000-000000000002','recipient');

set local role anon;
do $$begin
 if has_table_privilege(current_user,'public.coupons','select') then
  raise exception 'Anonymous role can read coupons';
 end if;
 if has_function_privilege(current_user,'public.request_coupon(smallint,timestamptz,uuid)','execute') then
  raise exception 'Anonymous role can request coupons';
 end if;
end$$;

set local role authenticated;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000003',true);
do $$begin
 if (select count(*) from public.coupons) <> 0 then raise exception 'Unlinked user sees coupons'; end if;
 if public.has_xodo_role(null) then raise exception 'Unlinked user has an Xodó role'; end if;
 begin
  perform public.issue_recipient_invitation();
  raise exception 'Unlinked user can issue invitations';
 exception when insufficient_privilege then null;
 end;
end$$;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000001',true);
do $$begin
 if (select count(*) from public.coupons) <> 30 then raise exception 'Admin cannot read the catalog'; end if;
 if not public.has_xodo_role('admin') then raise exception 'Admin role missing'; end if;
end$$;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
do $$begin
 if (select count(*) from public.coupons) <> 30 then raise exception 'Recipient cannot read the catalog'; end if;
 if not public.has_xodo_role('recipient') then raise exception 'Recipient role missing'; end if;
 begin
  perform public.issue_recipient_invitation();
  raise exception 'Recipient can issue invitations';
 exception when insufficient_privilege then null;
 end;
end$$;
rollback;

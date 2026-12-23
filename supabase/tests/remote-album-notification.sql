-- Disposable fixture, reverted in the same transaction.
begin;
do $$begin
 if exists(select 1 from public.user_roles where role='recipient') then
  raise exception 'Use an isolated test project when a recipient is already linked';
 end if;
end$$;
insert into auth.users(id,email,email_confirmed_at)
values('e4000000-0000-4000-8000-000000000001','xodo-album-test@example.invalid',now());
insert into public.user_roles(user_id,role) values('e4000000-0000-4000-8000-000000000001','recipient');
insert into public.coupon_requests(id,coupon_id,recipient_id,scheduled_for,originally_requested_for,status,idempotency_key)
values('e4000000-0000-4000-8000-000000000002',1,'e4000000-0000-4000-8000-000000000001',now(),now(),'completed','e4000000-0000-4000-8000-000000000003');
insert into public.coupon_completions(coupon_id,first_request_id) values(1,'e4000000-0000-4000-8000-000000000002');
insert into public.media_assets(id,owner_id,object_path,section,coupon_id,mime_type,byte_size,content_hash)
values('e4000000-0000-4000-8000-000000000004','e4000000-0000-4000-8000-000000000001','test/album-photo','album',1,'image/jpeg',3,repeat('a',64));
update public.media_assets set state='published' where id='e4000000-0000-4000-8000-000000000004';
update public.media_assets set state='published' where id='e4000000-0000-4000-8000-000000000004';
do $$begin
 if (select count(*) from public.notifications where kind='album_photo' and request_id='e4000000-0000-4000-8000-000000000002')
    <> (select count(*) from public.user_roles where role='admin') then
  raise exception 'Expected exactly one album notice per admin';
 end if;
end$$;
set local role authenticated;
select set_config('request.jwt.claim.sub','e4000000-0000-4000-8000-000000000001',true);
select public.set_album_cover('e4000000-0000-4000-8000-000000000004');
do $$begin
 if not exists(select 1 from public.media_assets where id='e4000000-0000-4000-8000-000000000004' and is_cover) then
  raise exception 'Cover not set';
 end if;
end$$;
rollback;

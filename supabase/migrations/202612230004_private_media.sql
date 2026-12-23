-- Initial image-only media foundation. Storage buckets are private and never cache personal media in the app.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('xodo-private','xodo-private',false,6291456,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
do $$ begin
  if not exists(select 1 from storage.buckets where id='xodo-private' and public=false
      and file_size_limit=6291456 and allowed_mime_types=array['image/jpeg','image/png','image/webp']) then
    raise exception 'existing xodo-private bucket has incompatible security settings';
  end if;
end $$;

create table public.media_assets (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id),
 object_path text not null unique,
 section text not null check (section in ('intro','home','access','coupon','album','avatar')),
 coupon_id smallint references public.coupons(id),
 state text not null default 'pending' check (state in ('pending','published')),
 caption text not null default '' check (char_length(caption)<=300),
 mime_type text not null check (mime_type in ('image/jpeg','image/png','image/webp')),
 byte_size bigint not null check (byte_size between 1 and 6291456),
 content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
 position integer not null default 0,
 created_at timestamptz not null default now(),
 check ((section='album' and coupon_id is not null) or section<>'album')
);
create index media_assets_section_order on public.media_assets(section,position,created_at);
create unique index media_exact_duplicate on public.media_assets(owner_id,content_hash,section,coalesce(coupon_id,0));
alter table public.media_assets enable row level security;
revoke all on public.media_assets from public,anon,authenticated;
grant select on public.media_assets to authenticated;
create policy visible_media on public.media_assets for select to authenticated using (
  (select public.has_xodo_role('admin')) or
  ((select public.has_xodo_role('recipient')) and (state='published' or owner_id=(select auth.uid())))
);

-- A reservation is bound to the authenticated uploader and an unpredictable path.
create function public.reserve_media(p_section text,p_coupon_id smallint,p_mime text,p_size bigint,p_hash text,p_caption text default '')
returns public.media_assets language plpgsql security definer set search_path='' as $$
declare asset public.media_assets%rowtype; actor uuid:=auth.uid(); asset_id uuid:=gen_random_uuid();
begin
 if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode='42501'; end if;
 if p_section is null or p_mime is null or p_size is null or p_hash is null or p_caption is null then raise exception 'missing input' using errcode='22023'; end if;
 if p_section='album' then
   if p_coupon_id is null or not exists(select 1 from public.coupon_completions cc join public.coupon_requests r on r.id=cc.first_request_id where cc.coupon_id=p_coupon_id and r.status='completed' and (r.recipient_id=actor or public.has_xodo_role('admin'))) then
    raise exception 'experience must be completed' using errcode='22023';
   end if;
 elsif not public.has_xodo_role('admin') then raise exception 'not authorized' using errcode='42501';
 end if;
 insert into public.media_assets(id,owner_id,object_path,section,coupon_id,mime_type,byte_size,content_hash,caption)
 values(asset_id,actor,actor::text||'/'||asset_id::text,p_section,p_coupon_id,p_mime,p_size,p_hash,p_caption) returning * into asset;
 return asset;
end $$;
revoke all on function public.reserve_media(text,smallint,text,bigint,text,text) from public,anon;
grant execute on function public.reserve_media(text,smallint,text,bigint,text,text) to authenticated;

create policy xodo_media_read on storage.objects for select to authenticated using (
 bucket_id='xodo-private' and exists(select 1 from public.media_assets m where m.object_path=name)
);
create policy xodo_media_upload on storage.objects for insert to authenticated with check (
 bucket_id='xodo-private' and exists(select 1 from public.media_assets m where m.object_path=name and m.owner_id=(select auth.uid()) and m.state='pending')
);
create policy xodo_media_delete on storage.objects for delete to authenticated using (
 bucket_id='xodo-private' and exists(select 1 from public.media_assets m where m.object_path=name and (m.owner_id=(select auth.uid()) or (select public.has_xodo_role('admin'))))
);

create function public.publish_media(p_asset_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare m public.media_assets%rowtype; object_metadata jsonb;
begin
 select * into m from public.media_assets where id=p_asset_id for update;
 if not found or not public.has_xodo_role(null) or m.owner_id<>auth.uid() then raise exception 'not authorized' using errcode='42501'; end if;
 if m.state='published' then return; end if;
 select metadata into object_metadata from storage.objects where bucket_id='xodo-private' and name=m.object_path;
 if object_metadata is null or coalesce(object_metadata->>'mimetype','')<>m.mime_type
   or coalesce(object_metadata->>'size','') !~ '^[0-9]+$'
   or (object_metadata->>'size')::bigint<>m.byte_size then
   raise exception 'uploaded object does not match reservation' using errcode='22023';
 end if;
 update public.media_assets set state='published' where id=m.id;
end $$;
revoke all on function public.publish_media(uuid) from public,anon;
grant execute on function public.publish_media(uuid) to authenticated;

-- The Storage API must remove the bytes first; SQL must never delete storage.objects.
create function public.forget_media(p_asset_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare m public.media_assets%rowtype;
begin
 select * into m from public.media_assets where id=p_asset_id for update;
 if not found or not public.has_xodo_role(null) or not (m.owner_id=auth.uid() or public.has_xodo_role('admin')) then raise exception 'not authorized' using errcode='42501'; end if;
 if exists(select 1 from storage.objects where bucket_id='xodo-private' and name=m.object_path) then raise exception 'remove storage object first' using errcode='22023'; end if;
 delete from public.media_assets where id=m.id;
end $$;
revoke all on function public.forget_media(uuid) from public,anon;
grant execute on function public.forget_media(uuid) to authenticated;

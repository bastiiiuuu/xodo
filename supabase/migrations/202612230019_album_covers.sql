alter table public.media_assets add column is_cover boolean not null default false;
alter table public.media_assets add constraint album_cover_only
 check (not is_cover or (section='album' and coupon_id is not null and state='published'));
create unique index one_album_cover_per_coupon on public.media_assets(coupon_id) where is_cover;

create function public.set_album_cover(p_asset_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare asset public.media_assets%rowtype;
begin
 if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode='42501'; end if;
 select * into asset from public.media_assets where id=p_asset_id;
 if not found or asset.section<>'album' or asset.state<>'published' or asset.coupon_id is null then
  raise exception 'published album photo required' using errcode='22023';
 end if;
 if not (public.has_xodo_role('admin') or (public.has_xodo_role('recipient') and exists(
   select 1 from public.coupon_completions c join public.coupon_requests r on r.id=c.first_request_id
   where c.coupon_id=asset.coupon_id and r.recipient_id=auth.uid() and r.status='completed'))) then
  raise exception 'not authorized' using errcode='42501';
 end if;
 -- Serializes competing selections before clearing and setting the cover.
 perform pg_advisory_xact_lock(6180525,asset.coupon_id::integer);
 select * into asset from public.media_assets where id=p_asset_id for update;
 if not found or asset.state<>'published' or asset.section<>'album' then
  raise exception 'published album photo required' using errcode='22023';
 end if;
 update public.media_assets set is_cover=false where coupon_id=asset.coupon_id and is_cover and id<>asset.id;
 update public.media_assets set is_cover=true where id=asset.id;
end $$;
revoke all on function public.set_album_cover(uuid) from public,anon;
grant execute on function public.set_album_cover(uuid) to authenticated;

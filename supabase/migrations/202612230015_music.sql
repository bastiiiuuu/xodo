-- Optional audio. The bucket is private; do not publish music without permission.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('xodo-audio','xodo-audio',false,15728640,array['audio/mpeg','audio/mp4','audio/ogg']) on conflict(id) do nothing;
do $$ begin
 if not exists(select 1 from storage.buckets where id='xodo-audio' and public=false and file_size_limit=15728640 and allowed_mime_types=array['audio/mpeg','audio/mp4','audio/ogg']) then
  raise exception 'existing xodo-audio bucket has incompatible security settings';
 end if;
end $$;
create table public.music_tracks (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id),
 object_path text unique not null,
 title text not null check(char_length(title) between 1 and 120),
 mime_type text not null check(mime_type in ('audio/mpeg','audio/mp4','audio/ogg')),
 byte_size bigint not null check(byte_size between 1 and 15728640),
 state text not null default 'pending' check(state in ('pending','ready')),
 active boolean not null default false,
 created_at timestamptz not null default now(),
 check(not active or state='ready')
);
create unique index one_active_music_track on public.music_tracks(active) where active;
alter table public.music_tracks enable row level security;
revoke all on public.music_tracks from public,anon,authenticated;
grant select on public.music_tracks to authenticated;
create policy visible_music on public.music_tracks for select to authenticated using
 ((select public.has_xodo_role('admin')) or ((select public.has_xodo_role('recipient')) and active and state='ready'));

create function public.reserve_music(p_title text,p_mime text,p_size bigint) returns public.music_tracks
language plpgsql security definer set search_path='' as $$
declare item public.music_tracks%rowtype; asset_id uuid:=gen_random_uuid(); actor uuid:=auth.uid();
begin
 if not public.has_xodo_role('admin') then raise exception 'not authorized' using errcode='42501'; end if;
 if p_title is null or char_length(btrim(p_title)) not between 1 and 120 or p_mime not in ('audio/mpeg','audio/mp4','audio/ogg') or p_mime is null or p_size is null or p_size not between 1 and 15728640 then
  raise exception 'invalid track' using errcode='22023';
 end if;
 insert into public.music_tracks(id,owner_id,object_path,title,mime_type,byte_size)
 values(asset_id,actor,actor::text||'/'||asset_id::text,btrim(p_title),p_mime,p_size) returning * into item;
 return item;
end $$;
revoke all on function public.reserve_music(text,text,bigint) from public,anon;
grant execute on function public.reserve_music(text,text,bigint) to authenticated;

create policy xodo_audio_read on storage.objects for select to authenticated using
 (bucket_id='xodo-audio' and exists(select 1 from public.music_tracks m where m.object_path=name));
create policy xodo_audio_upload on storage.objects for insert to authenticated with check
 (bucket_id='xodo-audio' and exists(select 1 from public.music_tracks m where m.object_path=name and m.owner_id=(select auth.uid()) and m.state='pending' and (select public.has_xodo_role('admin'))));
create policy xodo_audio_delete on storage.objects for delete to authenticated using
 (bucket_id='xodo-audio' and (select public.has_xodo_role('admin')) and exists(select 1 from public.music_tracks m where m.object_path=name));

create function public.activate_music(p_track_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare item public.music_tracks%rowtype; meta jsonb;
begin
 if not public.has_xodo_role('admin') then raise exception 'not authorized' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(6180524);
 select * into item from public.music_tracks where id=p_track_id for update;
 if not found then raise exception 'track unavailable' using errcode='22023'; end if;
 select metadata into meta from storage.objects where bucket_id='xodo-audio' and name=item.object_path;
 if meta is null or coalesce(meta->>'mimetype','')<>item.mime_type or coalesce(meta->>'size','') !~ '^[0-9]+$' or (meta->>'size')::bigint<>item.byte_size then
  raise exception 'uploaded object does not match reservation' using errcode='22023';
 end if;
 update public.music_tracks set active=false where active and id<>item.id;
 update public.music_tracks set state='ready',active=true where id=item.id;
end $$;
revoke all on function public.activate_music(uuid) from public,anon;
grant execute on function public.activate_music(uuid) to authenticated;

create function public.forget_music(p_track_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare item public.music_tracks%rowtype;
begin
 if not public.has_xodo_role('admin') then raise exception 'not authorized' using errcode='42501'; end if;
 select * into item from public.music_tracks where id=p_track_id for update;
 if not found then raise exception 'track unavailable' using errcode='22023'; end if;
 if exists(select 1 from storage.objects where bucket_id='xodo-audio' and name=item.object_path) then raise exception 'remove storage object first' using errcode='22023'; end if;
 delete from public.music_tracks where id=item.id;
end $$;
revoke all on function public.forget_music(uuid) from public,anon;
grant execute on function public.forget_music(uuid) to authenticated;

alter table public.user_preferences add column audio_volume numeric(4,3) not null default 0.5 check(audio_volume between 0 and 1);
alter table public.user_preferences add column audio_muted boolean not null default false;
create function public.get_audio_settings() returns table(volume numeric,muted boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode='42501'; end if;
 return query select coalesce((select p.audio_volume from public.user_preferences p where p.user_id=auth.uid()),0.5),
 coalesce((select p.audio_muted from public.user_preferences p where p.user_id=auth.uid()),false);
end $$;
create function public.set_audio_settings(p_volume numeric,p_muted boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode='42501'; end if;
 if p_volume is null or p_volume<0 or p_volume>1 or p_muted is null then raise exception 'invalid settings' using errcode='22023'; end if;
 insert into public.user_preferences(user_id,audio_volume,audio_muted) values(auth.uid(),p_volume,p_muted)
 on conflict(user_id) do update set audio_volume=excluded.audio_volume,audio_muted=excluded.audio_muted;
end $$;
revoke all on function public.get_audio_settings(),public.set_audio_settings(numeric,boolean) from public,anon;
grant execute on function public.get_audio_settings(),public.set_audio_settings(numeric,boolean) to authenticated;

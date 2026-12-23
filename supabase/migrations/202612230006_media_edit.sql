-- Media metadata is editable by an administrator or the creator of an album item.
alter table public.media_assets add column revision integer not null default 1 check (revision>0);
create function public.edit_media(p_asset_id uuid,p_expected_revision integer,p_caption text,p_position integer)
returns public.media_assets language plpgsql security definer set search_path='' as $$
declare m public.media_assets%rowtype;
begin
 if not public.has_xodo_role(null) then raise exception 'not authorized' using errcode='42501'; end if;
 if p_asset_id is null or p_expected_revision is null or p_expected_revision<1 or p_caption is null or char_length(p_caption)>300 or p_position is null or p_position not between 0 and 100000 then
  raise exception 'invalid media data' using errcode='22023';
 end if;
 select * into m from public.media_assets where id=p_asset_id for update;
 if not found or not (public.has_xodo_role('admin') or (public.has_xodo_role('recipient') and m.owner_id=auth.uid() and m.section='album')) then
  raise exception 'not authorized' using errcode='42501';
 end if;
 if m.revision<>p_expected_revision then raise exception 'media changed' using errcode='40001'; end if;
 update public.media_assets set caption=btrim(p_caption),position=p_position,revision=revision+1 where id=m.id returning * into m;
 insert into public.audit_logs(actor_id,action,entity_id) values(auth.uid(),'media.edit',m.id::text);
 return m;
end $$;
revoke all on function public.edit_media(uuid,integer,text,integer) from public,anon;
grant execute on function public.edit_media(uuid,integer,text,integer) to authenticated;

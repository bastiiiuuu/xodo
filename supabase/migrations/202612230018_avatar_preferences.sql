alter table public.user_preferences
 add column avatar_style text not null default 'shark' check(avatar_style in ('shark','cat')),
 add column avatar_background text not null default 'lilac' check(avatar_background in ('lilac','rose','night')),
 add column avatar_festive boolean not null default false;

create function public.get_avatar_preferences()
returns table(avatar_style text,avatar_background text,avatar_festive boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_xodo_role('recipient') then raise exception 'not authorized' using errcode='42501'; end if;
 return query select coalesce(p.avatar_style,'shark'),coalesce(p.avatar_background,'lilac'),coalesce(p.avatar_festive,false)
 from (select 1) seed left join public.user_preferences p on p.user_id=auth.uid();
end $$;

create function public.set_avatar_preferences(p_style text,p_background text,p_festive boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.has_xodo_role('recipient') then raise exception 'not authorized' using errcode='42501'; end if;
 if p_style is null or p_style not in ('shark','cat') or p_background is null
    or p_background not in ('lilac','rose','night') or p_festive is null then
  raise exception 'invalid avatar settings' using errcode='22023';
 end if;
 insert into public.user_preferences(user_id,avatar_style,avatar_background,avatar_festive)
 values(auth.uid(),p_style,p_background,p_festive)
 on conflict(user_id) do update set avatar_style=excluded.avatar_style,
  avatar_background=excluded.avatar_background,avatar_festive=excluded.avatar_festive;
end $$;
revoke all on function public.get_avatar_preferences(),public.set_avatar_preferences(text,text,boolean) from public,anon;
grant execute on function public.get_avatar_preferences(),public.set_avatar_preferences(text,text,boolean) to authenticated;

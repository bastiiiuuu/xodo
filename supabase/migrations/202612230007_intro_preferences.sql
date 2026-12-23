-- Intro state belongs to the authenticated recipient and is not an authorization grant.
create table public.user_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 intro_seen_at timestamptz
);
alter table public.user_preferences enable row level security;
revoke all on public.user_preferences from public,anon,authenticated;

create function public.get_intro_seen() returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_xodo_role('recipient') then raise exception 'not authorized' using errcode='42501'; end if;
 return exists(select 1 from public.user_preferences where user_id=auth.uid() and intro_seen_at is not null);
end $$;
revoke all on function public.get_intro_seen() from public,anon;
grant execute on function public.get_intro_seen() to authenticated;

create function public.mark_intro_seen() returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.has_xodo_role('recipient') then raise exception 'not authorized' using errcode='42501'; end if;
 insert into public.user_preferences(user_id,intro_seen_at) values(auth.uid(),now())
  on conflict(user_id) do update set intro_seen_at=coalesce(public.user_preferences.intro_seen_at,excluded.intro_seen_at);
end $$;
revoke all on function public.mark_intro_seen() from public,anon;
grant execute on function public.mark_intro_seen() to authenticated;

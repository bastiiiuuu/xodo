create function public.get_experience_progress() returns integer
language plpgsql stable security definer set search_path='' as $$
declare amount integer;
begin
 if not public.has_xodo_role('recipient') then raise exception 'not authorized' using errcode='42501'; end if;
 select count(*)::integer into amount from public.coupon_completions cc
 join public.coupon_requests cr on cr.id=cc.first_request_id
 where cr.recipient_id=auth.uid() and cr.status='completed';
 return amount;
end $$;
revoke all on function public.get_experience_progress() from public,anon;
grant execute on function public.get_experience_progress() to authenticated;

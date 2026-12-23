-- Status is derived from server time and authoritative requests, never from client storage.
create function public.get_coupon_states() returns table(coupon_id smallint, state text, already_completed boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_xodo_role('recipient') then raise exception 'not authorized' using errcode='42501'; end if;
 return query
 select c.id,
  case when now() < ('2027-01-01 00:00:00'::timestamp at time zone 'America/Santiago') then 'locked'
       when pending.status is not null then pending.status
       when done.completed and not c.unlimited then 'completed'
       else 'available' end,
  done.completed
 from public.coupons c
 cross join lateral (select exists(select 1 from public.coupon_completions cc
   join public.coupon_requests cr on cr.id=cc.first_request_id
   where cc.coupon_id=c.id and cr.recipient_id=auth.uid() and cr.status='completed') as completed) done
 left join lateral (select r.status from public.coupon_requests r where r.coupon_id=c.id and r.recipient_id=auth.uid()
   and r.status in ('requested','confirmed','rescheduled') order by r.requested_at desc limit 1) pending on true
 where c.active order by c.id;
end $$;
revoke all on function public.get_coupon_states() from public,anon;
grant execute on function public.get_coupon_states() to authenticated;

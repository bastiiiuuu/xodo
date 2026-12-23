-- Notify administrators when the recipient publishes a photo for a completed experience.
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in
 ('request','cancelled','confirmed','reschedule_proposed','reschedule_accepted','reschedule_declined',
  'completed','secret_unlocked','reminder_24h','reminder_2h','album_photo'));

create function public.notify_album_photo() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if old.state='pending' and new.state='published' and new.section='album' then
  insert into public.notifications(recipient_id,request_id,kind)
  select administrator.user_id,completion.first_request_id,'album_photo'
  from public.coupon_completions completion
  join public.coupon_requests request on request.id=completion.first_request_id
  join public.user_roles owner_role on owner_role.user_id=new.owner_id and owner_role.role='recipient'
  join public.user_roles administrator on administrator.role='admin'
  where completion.coupon_id=new.coupon_id and request.recipient_id=new.owner_id
    and request.status='completed' and administrator.user_id<>new.owner_id;
 end if;
 return new;
end $$;
revoke all on function public.notify_album_photo() from public,anon,authenticated;
create trigger notify_album_photo after update of state on public.media_assets
 for each row when (old.state is distinct from new.state)
 execute function public.notify_album_photo();

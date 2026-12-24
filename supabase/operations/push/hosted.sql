-- Run as postgres on the hosted project only. Pass the project ref via the scheduler.
begin;
create extension if not exists pg_net with schema extensions;
revoke all on net.http_request_queue from public, anon, authenticated;
create or replace function xodo_ops.dispatch_due(project_ref text, probe boolean default false)
returns bigint language plpgsql security invoker set search_path='' as $$
declare token uuid; request_id bigint;
begin
 if project_ref is null or project_ref !~ '^[a-z]{20}$' then raise exception 'Invalid project'; end if;
 delete from xodo_ops.push_tickets where expires_at<=clock_timestamp();
 if not probe and not exists(select from public.push_delivery_jobs
   where (status='queued' and next_attempt_at<=now()) or (status='leased' and lease_until<=now()))
 then return null; end if;
 if probe and exists(select from public.push_delivery_jobs where status in ('queued','leased'))
 then raise exception 'Probe requires idle queue'; end if;
 insert into xodo_ops.push_tickets default values returning ticket into token;
 select net.http_post(
  url:='https://'||project_ref||'.supabase.co/functions/v1/push-dispatch',
  headers:=jsonb_build_object('Content-Type','application/json','x-xodo-ticket',token),
  body:='{}'::jsonb,timeout_milliseconds:=20000
 ) into request_id;
 return request_id;
end $$;
revoke all on function xodo_ops.dispatch_due(text,boolean) from public,anon,authenticated,service_role;
commit;

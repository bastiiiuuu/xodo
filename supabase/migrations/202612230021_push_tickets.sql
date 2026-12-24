-- Only the scheduler writes tickets. The API can consume one via the service role.
create schema if not exists xodo_ops;
revoke all on schema xodo_ops from public, anon, authenticated, service_role;
create table xodo_ops.push_tickets (
 ticket uuid primary key default gen_random_uuid(),
 expires_at timestamptz not null default (clock_timestamp()+interval '45 seconds')
);
revoke all on xodo_ops.push_tickets from public, anon, authenticated, service_role;
alter table xodo_ops.push_tickets enable row level security;
create function public.consume_push_ticket(p_ticket uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 delete from xodo_ops.push_tickets where ticket=p_ticket and expires_at>clock_timestamp();
 return found;
end $$;
revoke all on function public.consume_push_ticket(uuid) from public, anon, authenticated;
grant execute on function public.consume_push_ticket(uuid) to service_role;

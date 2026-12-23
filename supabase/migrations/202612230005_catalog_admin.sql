-- Catalog changes are administrative, versioned, and audited without recording private text.
alter table public.coupons add column revision integer not null default 1 check (revision > 0);
create table public.audit_logs (
 id bigint generated always as identity primary key,
 actor_id uuid not null references auth.users(id),
 action text not null,
 entity_id text not null,
 created_at timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from public,anon,authenticated;
grant select on public.audit_logs to authenticated;
create policy admin_audit_read on public.audit_logs for select to authenticated using ((select public.has_xodo_role('admin')));

create function public.edit_coupon(p_id smallint,p_expected_revision integer,p_name text,p_experience text,p_category text,p_notice_hours integer)
returns public.coupons language plpgsql security definer set search_path='' as $$
declare result public.coupons%rowtype;
begin
 if not public.has_xodo_role('admin') then raise exception 'not authorized' using errcode='42501'; end if;
 if p_id is null or p_expected_revision is null or p_expected_revision < 1 or
    p_name is null or char_length(btrim(p_name)) not between 1 and 120 or
    p_experience is null or char_length(btrim(p_experience)) not between 1 and 500 or
    p_category is null or char_length(btrim(p_category)) not between 1 and 80 or
    p_notice_hours is null or p_notice_hours not between 0 and 8760 then
   raise exception 'invalid coupon data' using errcode='22023';
 end if;
 update public.coupons set name=btrim(p_name),experience=btrim(p_experience),category=btrim(p_category),
   notice_hours=p_notice_hours,revision=revision+1,updated_at=now()
   where id=p_id and revision=p_expected_revision returning * into result;
 if not found then raise exception 'coupon changed or not found' using errcode='40001'; end if;
 insert into public.audit_logs(actor_id,action,entity_id) values(auth.uid(),'coupon.edit',p_id::text);
 return result;
end $$;
revoke all on function public.edit_coupon(smallint,integer,text,text,text,integer) from public,anon;
grant execute on function public.edit_coupon(smallint,integer,text,text,text,integer) to authenticated;

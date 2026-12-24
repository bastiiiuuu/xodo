begin;
do $$
declare fresh uuid; expired uuid;
begin
 if has_function_privilege('anon','public.consume_push_ticket(uuid)','execute')
 or has_function_privilege('authenticated','public.consume_push_ticket(uuid)','execute')
 or has_table_privilege('authenticated','xodo_ops.push_tickets','select')
 or not has_function_privilege('service_role','public.consume_push_ticket(uuid)','execute')
 then raise exception 'Unexpected ticket permissions'; end if;
 insert into xodo_ops.push_tickets default values returning ticket into fresh;
 insert into xodo_ops.push_tickets(expires_at) values(now()-interval '1 minute') returning ticket into expired;
 if public.consume_push_ticket(expired) then raise exception 'Expired ticket'; end if;
 if not public.consume_push_ticket(fresh) then raise exception 'Invalid fresh ticket'; end if;
 if public.consume_push_ticket(fresh) then raise exception 'Replay'; end if;
end $$;
rollback;
select true as ticket_tests_passed;

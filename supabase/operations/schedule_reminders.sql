-- Manual, optional operation: run only after migrations and a real integration test.
-- Requires Supabase Cron/pg_cron enabled and a trusted database operator.
-- Do not overwrite an existing job with the same name.
do $$ begin
 if exists(select 1 from cron.job where jobname='xodo-internal-reminders') then
  raise exception 'job already exists; inspect it before changing it';
 end if;
 perform cron.schedule('xodo-internal-reminders','* * * * *','select public.deliver_due_reminders(100)');
end $$;

-- Manual, optional operation: run only after migrations and a real integration test.
-- Requires Supabase Cron/pg_cron enabled and a trusted database operator.
-- Do not overwrite an existing job with the same name.
do $$ begin
 if exists(select 1 from cron.job where jobname in ('xodo-internal-reminders','xodo-reminder-retention')) then
  raise exception 'job already exists; inspect it before changing it';
 end if;
 perform cron.schedule('xodo-internal-reminders','* * * * *','select public.deliver_due_reminders(100)');
 perform cron.schedule('xodo-reminder-retention','17 4 * * *',
  $retention$delete from cron.job_run_details
   where jobid in (select jobid from cron.job where jobname in ('xodo-internal-reminders','xodo-reminder-retention'))
   and start_time < now() - interval '14 days'$retention$);
end $$;

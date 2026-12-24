-- Run after an authenticated empty probe and physical delivery. Replace PROJECT_REF first.
do $$
declare ref text:='PROJECT_REF';
begin
 if ref !~ '^[a-z]{20}$' or exists(select from cron.job where jobname in ('xodo-push','xodo-push-retention'))
 then raise exception 'Check project reference and existing jobs'; end if;
 perform cron.schedule('xodo-push','* * * * *',format('select xodo_ops.dispatch_due(%L)',ref));
 perform cron.schedule('xodo-push-retention','27 4 * * *',
  $cleanup$delete from cron.job_run_details
    where jobid in (select jobid from cron.job where jobname in ('xodo-push','xodo-push-retention'))
      and start_time < now() - interval '14 days'$cleanup$);
end $$;

import {readFile} from 'node:fs/promises'
import {beforeAll,afterAll,describe,it,expect} from 'vitest'
import {PGlite} from '@electric-sql/pglite'
const admin='00000000-0000-4000-8000-000000000001',recipient='00000000-0000-4000-8000-000000000002'
let db:PGlite
const endpoint='https://fcm.googleapis.com/fcm/send/test',pkey='a'.repeat(87),auth='b'.repeat(22)
async function as(id:string){await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${id}',false)`)}
async function owner(){await db.exec('reset role')}
async function worker(){await db.exec('set role service_role')}
async function claim(){return (await db.query<{job_id:string;lease_id:string;endpoint:string}>('select * from public.claim_push_jobs(25)')).rows}
async function finish(id:string,lease:string,outcome:string,code:string|null=null){await db.query('select public.finish_push_job($1,$2,$3,$4)',[id,lease,outcome,code])}
beforeAll(async()=>{
 db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
 create schema test;create table test.clock(value timestamptz);insert into test.clock values('2027-01-02T12:00:00Z');
 create function test.now() returns timestamptz language sql stable as $$select value from test.clock$$`)
 for(const file of ['202612230001_coupon_core.sql','202612230002_proposals_notifications.sql','202612230003_secret_reward.sql','202612230005_catalog_admin.sql','202612230012_internal_reminders.sql','202612230013_push_subscriptions.sql','202612230014_push_outbox.sql'])
  await db.exec((await readFile(`supabase/migrations/${file}`,'utf8')).replaceAll('now()','test.now()'))
 await db.exec(`insert into auth.users values('${admin}'),('${recipient}');insert into public.user_roles(user_id,role) values('${admin}','admin'),('${recipient}','recipient')`)
 await db.exec(await readFile('supabase/seed.sql','utf8'))
 await as(recipient);await db.query('select public.register_push_subscription($1,$2,$3)',[endpoint,pkey,auth])
},30000)
afterAll(async()=>{await db?.close()})
async function notification(id:string){await owner();await db.query("insert into public.notifications(id,recipient_id,kind) values($1,$2,'secret_unlocked')",[id,recipient])}
describe('cola de envío push',()=>{
 it('no expone credenciales al cliente ni permite reclamar trabajos',async()=>{
  await notification('00000000-0000-4000-8000-000000000011')
  await as(recipient);await expect(db.query('select * from public.push_delivery_jobs')).resolves.toMatchObject({rows:[]})
  await expect(claim()).rejects.toThrow()
  await worker();const jobs=await claim();expect(jobs).toHaveLength(1);expect(jobs[0].endpoint).toBe(endpoint)
  expect(await claim()).toHaveLength(0)
  await expect(finish(jobs[0].job_id,'00000000-0000-4000-8000-000000000000','delivered')).rejects.toThrow('lease unavailable')
  await finish(jobs[0].job_id,jobs[0].lease_id,'delivered');await expect(finish(jobs[0].job_id,jobs[0].lease_id,'delivered')).rejects.toThrow('lease unavailable')
 })
 it('reintenta con espera y limita fallos, con reenvío autorizado',async()=>{
  await notification('00000000-0000-4000-8000-000000000012');await worker()
  let item=(await claim())[0];await finish(item.job_id,item.lease_id,'retry','TRANSIENT');expect(await claim()).toHaveLength(0)
  await owner();await db.exec("update test.clock set value='2027-01-02T12:02:00Z'");await worker()
  item=(await claim())[0];await finish(item.job_id,item.lease_id,'permanent','OTHER')
  await as(recipient);await expect(db.query('select public.retry_failed_push_job($1)',[item.job_id])).rejects.toThrow('not authorized')
  await as(admin);await db.query('select public.retry_failed_push_job($1)',[item.job_id])
  await worker();const retry=await claim();expect(retry).toHaveLength(1);await finish(retry[0].job_id,retry[0].lease_id,'delivered')
 })
 it('vence concesiones abandonadas y detiene los reintentos tras cinco intentos',async()=>{
  await notification('00000000-0000-4000-8000-000000000015');await worker();const first=(await claim())[0]
  await owner();await db.exec("update test.clock set value='2027-01-02T12:04:00Z'");await worker()
  const renewed=(await claim())[0];expect(renewed.lease_id).not.toBe(first.lease_id)
  await expect(finish(first.job_id,first.lease_id,'delivered')).rejects.toThrow('lease unavailable')
  await finish(renewed.job_id,renewed.lease_id,'retry','TRANSIENT')
  for(let attempt=3;attempt<=5;attempt++){
   await owner();await db.exec("update test.clock set value=value+interval '1 hour'");await worker()
   const job=(await claim())[0];await finish(job.job_id,job.lease_id,'retry','TRANSIENT')
  }
  await owner();const job=await db.query<{status:string;attempts:number}>('select status,attempts from public.push_delivery_jobs where id=$1',[first.job_id])
  expect(job.rows[0]).toEqual({status:'failed',attempts:5})
 })
 it('cancela avisos de recordatorios cuya cita ya cambió',async()=>{
  await owner();await db.exec(`insert into public.coupon_requests(id,coupon_id,recipient_id,scheduled_for,originally_requested_for,status,idempotency_key)
    values('00000000-0000-4000-8000-000000000020',1,'${recipient}',test.now()+interval '3 hours',test.now()+interval '3 hours','confirmed','00000000-0000-4000-8000-000000000020')`)
  await db.exec("insert into public.notifications(id,recipient_id,request_id,kind) values('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000020','reminder_2h')")
  await db.exec("update public.coupon_requests set status='cancelled' where id='00000000-0000-4000-8000-000000000020'")
  await worker();const jobs=await claim()
  for(const job of jobs)await finish(job.job_id,job.lease_id,'delivered')
  await owner();const result=await db.query<{status:string}>("select status from public.push_delivery_jobs where notification_id='00000000-0000-4000-8000-000000000021'")
  expect(result.rows[0].status).toBe('cancelled')
 })
 it('anula trabajos cuando el usuario deja de consentir y elimina suscripciones caducadas',async()=>{
  await notification('00000000-0000-4000-8000-000000000013');await owner();await db.query('update public.notification_preferences set push_enabled=false where user_id=$1',[recipient])
  await worker();expect(await claim()).toHaveLength(0)
  await owner();expect((await db.query<{status:string}>("select status from public.push_delivery_jobs where notification_id='00000000-0000-4000-8000-000000000013'")).rows[0].status).toBe('cancelled')
  await as(recipient);await db.query('select public.register_push_subscription($1,$2,$3)',[endpoint,pkey,auth])
  await notification('00000000-0000-4000-8000-000000000014');await worker();const item=(await claim())[0];await finish(item.job_id,item.lease_id,'gone','INVALID_ENDPOINT')
  await owner();expect((await db.query('select * from public.push_subscriptions')).rows).toHaveLength(0)
  expect((await db.query<{status:string;subscription_id:null;last_error_code:string}>('select status,subscription_id,last_error_code from public.push_delivery_jobs where id=$1',[item.job_id])).rows[0]).toEqual({status:'failed',subscription_id:null,last_error_code:'INVALID_ENDPOINT'})
 })
})

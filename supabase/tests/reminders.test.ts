import {readFile} from 'node:fs/promises'
import {beforeAll,afterAll,describe,it,expect} from 'vitest'
import {PGlite} from '@electric-sql/pglite'
let db:PGlite
const recipient='00000000-0000-4000-8000-000000000001',admin='00000000-0000-4000-8000-000000000002',outsider='00000000-0000-4000-8000-000000000003'
async function as(id:string){await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${id}',false)`)}
async function time(value:string){await db.exec('reset role');await db.query('update test.clock set value=$1::timestamptz',[value])}
async function deliver(){await db.exec('set role service_role');return (await db.query<{n:number}>('select public.deliver_due_reminders(100) as n')).rows[0].n}
let requestId:string
beforeAll(async()=>{
 db=new PGlite()
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
 create schema test;create table test.clock(value timestamptz);insert into test.clock values('2027-01-02T12:00:00Z');
 create function test.now() returns timestamptz language sql stable as $$select value from test.clock$$`)
 for(const file of ['202612230001_coupon_core.sql','202612230002_proposals_notifications.sql','202612230003_secret_reward.sql','202612230012_internal_reminders.sql'])
  await db.exec((await readFile(`supabase/migrations/${file}`,'utf8')).replaceAll('now()','test.now()'))
 await db.exec(`insert into auth.users values('${recipient}'),('${admin}'),('${outsider}');insert into public.user_roles(user_id,role) values('${recipient}','recipient'),('${admin}','admin')`)
 await db.exec(await readFile('supabase/seed.sql','utf8'))
},30000)
afterAll(async()=>{await db?.close()})
describe('recordatorios internos',()=>{
 it('solo programa al confirmar y no concede acceso de procesador al cliente',async()=>{
  await as(recipient);requestId=(await db.query<{id:string}>("select (public.request_coupon(1::smallint,'2027-01-05T12:00:00Z','00000000-0000-4000-8000-000000000099')).id")).rows[0].id
  expect((await db.query('select * from public.notification_jobs')).rows).toHaveLength(0)
  await expect(db.query('select public.deliver_due_reminders(10)')).rejects.toThrow()
  await as(admin);await db.query("select public.update_coupon_request($1,'confirm')",[requestId])
  expect((await db.query("select * from public.notification_jobs where status='queued'")).rows).toHaveLength(4)
  await as(outsider);expect((await db.query('select * from public.notification_jobs')).rows).toHaveLength(0)
 })
 it('envía una sola vez a ambos usuarios y cancela trabajos obsoletos al reprogramar',async()=>{
  await time('2027-01-04T12:00:00Z');expect(await deliver()).toBe(2);expect(await deliver()).toBe(0)
  await as(admin);const notices=await db.query("select * from public.notifications where kind='reminder_24h'")
  expect(notices.rows).toHaveLength(1)
  await db.query("select public.update_coupon_request($1,'propose','2027-01-07T12:00:00Z')",[requestId])
  expect((await db.query("select * from public.notification_jobs where status='queued'")).rows).toHaveLength(0)
  await as(recipient);await db.query("select public.update_coupon_request($1,'accept')",[requestId])
  await as(admin);expect((await db.query("select * from public.notification_jobs where status='queued'")).rows).toHaveLength(4)
  await time('2027-01-05T10:00:00Z');expect(await deliver()).toBe(0)
  await time('2027-01-06T12:00:00Z');expect(await deliver()).toBe(2)
  await time('2027-01-07T10:00:00Z');expect(await deliver()).toBe(2);expect(await deliver()).toBe(0)
  await db.exec('reset role');expect((await db.query("select * from public.notifications where kind='reminder_2h'")).rows).toHaveLength(2)
 })
 it('descarta recordatorios tardíos después de la cita',async()=>{
  await time('2027-01-02T12:00:00Z');await as(recipient)
  const id=(await db.query<{id:string}>("select (public.request_coupon(2::smallint,'2027-01-05T12:00:00Z','00000000-0000-4000-8000-000000000098')).id")).rows[0].id
  await as(admin);await db.query("select public.update_coupon_request($1,'confirm')",[id])
  await time('2027-01-05T12:01:00Z');expect(await deliver()).toBe(4)
  await db.exec('reset role');expect((await db.query("select * from public.notification_jobs where request_id=$1 and status='cancelled'",[id])).rows).toHaveLength(4)
 })
 it('respeta la preferencia independiente de cada usuario',async()=>{
  await time('2027-01-02T12:00:00Z');await as(recipient)
  expect((await db.query<{enabled:boolean}>('select public.get_reminder_preference() as enabled')).rows[0].enabled).toBe(true)
  await db.query('select public.set_reminder_preference(false)')
  const id=(await db.query<{id:string}>("select (public.request_coupon(3::smallint,'2027-01-10T12:00:00Z','00000000-0000-4000-8000-000000000097')).id")).rows[0].id
  await as(admin);expect((await db.query<{enabled:boolean}>('select public.get_reminder_preference() as enabled')).rows[0].enabled).toBe(true)
  await db.query("select public.update_coupon_request($1,'confirm')",[id]);await time('2027-01-09T12:00:00Z');expect(await deliver()).toBe(2)
  await db.exec('reset role')
  const jobs=await db.query<{recipient_id:string,status:string}>("select recipient_id,status from public.notification_jobs where request_id=$1 and lead_hours=24",[id])
  expect(jobs.rows.find(x=>x.recipient_id===admin)?.status).toBe('sent')
  expect(jobs.rows.find(x=>x.recipient_id===recipient)?.status).toBe('cancelled')
 })
})

import {readFile} from 'node:fs/promises'
import {beforeAll,afterAll,describe,it,expect} from 'vitest'
import {PGlite} from '@electric-sql/pglite'
let db:PGlite
const admin='00000000-0000-4000-8000-000000000001',recipient='00000000-0000-4000-8000-000000000002',outsider='00000000-0000-4000-8000-000000000003'
const endpoint='https://fcm.googleapis.com/fcm/send/test-token',key='a'.repeat(87),auth='b'.repeat(22)
async function as(id:string){await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${id}',false)`)}
async function register(url:string,k=key,a=auth){await db.query('select public.register_push_subscription($1,$2,$3)',[url,k,a])}
beforeAll(async()=>{
 db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated`)
 for(const file of ['202612230001_coupon_core.sql','202612230002_proposals_notifications.sql','202612230003_secret_reward.sql','202612230012_internal_reminders.sql','202612230013_push_subscriptions.sql','202612230020_edge_push.sql'])await db.exec(await readFile(`supabase/migrations/${file}`,'utf8'))
 await db.exec(`insert into auth.users values('${admin}'),('${recipient}'),('${outsider}');insert into public.user_roles(user_id,role) values('${admin}','admin'),('${recipient}','recipient')`)
},30000)
afterAll(async()=>{await db?.close()})
describe('suscripciones push',()=>{
 it('restringe los datos y valida el destino y formato',async()=>{
  await as(outsider);await expect(register(endpoint)).rejects.toThrow('not authorized')
  await as(recipient);await expect(db.query('select * from public.push_subscriptions')).rejects.toThrow()
  await expect(register('http://fcm.googleapis.com/fcm/send/a')).rejects.toThrow('invalid subscription')
  await expect(register('https://fcm.googleapis.com.attacker.invalid/a')).rejects.toThrow('invalid subscription')
  await expect(register('https://fcm.googleapis.com@attacker.invalid/a')).rejects.toThrow('invalid subscription')
  const edge='https://wns2-ln2p.notify.windows.com/w/?token=test'
  await expect(register(edge.replace('.com/', '.com.evil.invalid/'))).rejects.toThrow('invalid subscription')
  await register(edge)
  await db.query('select public.remove_push_subscription($1)',[edge])
  await expect(register(endpoint,'short')).rejects.toThrow('invalid subscription')
 })
 it('permite registro idempotente, aísla cuentas y retira el último dispositivo',async()=>{
  await as(recipient);await register(endpoint);await register(endpoint)
  expect((await db.query<{owned:boolean}>('select public.owns_push_subscription($1) as owned',[endpoint])).rows[0].owned).toBe(true)
  await as(admin);await expect(register(endpoint)).rejects.toThrow('subscription unavailable')
  await db.query('select public.remove_push_subscription($1)',[endpoint])
  await as(recipient);expect((await db.query<{owned:boolean}>('select public.owns_push_subscription($1) as owned',[endpoint])).rows[0].owned).toBe(true)
  await db.query('select public.remove_push_subscription($1)',[endpoint]);expect((await db.query<{owned:boolean}>('select public.owns_push_subscription($1) as owned',[endpoint])).rows[0].owned).toBe(false)
  await db.exec('reset role');expect((await db.query<{push_enabled:boolean}>('select push_enabled from public.notification_preferences where user_id=$1',[recipient])).rows[0].push_enabled).toBe(false)
 })
})

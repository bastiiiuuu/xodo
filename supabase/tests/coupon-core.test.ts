import { readFile } from 'node:fs/promises'
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest'
import { PGlite } from '@electric-sql/pglite'

let db: PGlite
const recipient = '00000000-0000-4000-8000-000000000001'
const admin = '00000000-0000-4000-8000-000000000002'
const outsider = '00000000-0000-4000-8000-000000000003'
const key = (n:number) => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`
async function as(user: string) { await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${user}', false)`) }
async function owner() { await db.exec('reset role') }
async function request(id: number, date: string, k: number) {
  return db.query<{id:string}>(`select (public.request_coupon($1::smallint,$2::timestamptz,$3::uuid)).id`, [id,date,key(k)])
}
async function change(id: string, action: string, date: string | null = null) {
  return db.query(`select public.update_coupon_request($1::uuid,$2,$3::timestamptz)`, [id,action,date])
}
beforeAll(async () => {
  db = new PGlite()
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
    grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
    create schema test; create table test.clock(value timestamptz); insert into test.clock values ('2027-01-02 12:00:00+00');
    create function test.now() returns timestamptz language sql stable as $$ select value from test.clock $$;`)
  const migration = await readFile('supabase/migrations/202612230001_coupon_core.sql','utf8')
  // Only the test copy replaces the database clock; the shipped migration keeps PostgreSQL now().
  await db.exec(migration.replaceAll('now()', 'test.now()'))
  const proposals = await readFile('supabase/migrations/202612230002_proposals_notifications.sql','utf8')
  await db.exec(proposals.replaceAll('now()', 'test.now()'))
  await db.exec(await readFile('supabase/migrations/202612230008_progress.sql','utf8'))
  await db.exec((await readFile('supabase/migrations/202612230009_coupon_states.sql','utf8')).replaceAll('now()', 'test.now()'))
  await db.exec(`insert into auth.users values ('${recipient}'),('${admin}'),('${outsider}');
    insert into public.user_roles(user_id,role) values ('${recipient}','recipient'),('${admin}','admin');`)
  await db.exec(await readFile('supabase/seed.sql', 'utf8'))
}, 30000)
beforeEach(async () => { await owner(); await db.exec("update test.clock set value = '2027-01-02 12:00:00+00'") })
afterAll(async () => { await db?.close() })

describe('PostgreSQL: autorización e integridad de solicitudes', () => {
 it('no expone cupones ni permite operaciones a un usuario autenticado sin rol', async () => {
  await as(outsider)
  expect((await db.query('select * from public.coupons')).rows).toHaveLength(0)
  await expect(request(1,'2027-01-05T12:00:00Z',1)).rejects.toThrow('not authorized')
  await expect(db.query("update public.coupons set name='intruso' where id=1")).rejects.toThrow()
 })
 it('aplica fecha de apertura y anticipación en servidor', async () => {
  await owner(); await db.exec("update test.clock set value = '2026-12-31 22:00:00+00'"); await as(recipient)
  expect((await db.query<{state:string}>('select state from public.get_coupon_states()')).rows.every(row=>row.state==='locked')).toBe(true)
  await expect(request(1,'2027-01-05T12:00:00Z',2)).rejects.toThrow('not yet available')
  await owner(); await db.exec("update test.clock set value = '2027-01-02 12:00:00+00'"); await as(recipient)
  await expect(request(1,'2027-01-03T12:00:00Z',2)).rejects.toThrow('insufficient notice')
 })
 it('evita duplicados, es idempotente y restringe acciones administrativas', async () => {
  const first = await request(1,'2027-01-05T12:00:00Z',3); const id=first.rows[0].id
  expect((await request(1,'2027-01-05T12:00:00Z',3)).rows[0].id).toBe(id)
  await expect(request(1,'2027-01-06T12:00:00Z',3)).rejects.toThrow('idempotency')
  await expect(request(1,'2027-01-06T12:00:00Z',4)).rejects.toThrow('open request')
  await expect(change(id,'complete')).rejects.toThrow('action not allowed')
  await as(admin); await change(id,'propose','2027-01-06T12:00:00Z')
  await expect(change(id,'accept')).rejects.toThrow('action not allowed')
  await as(recipient); expect((await request(1,'2027-01-05T12:00:00Z',3)).rows[0].id).toBe(id)
  await change(id,'accept')
  await as(admin); await expect(change(id,'complete')).rejects.toThrow('in the future')
  await owner(); await db.exec("update test.clock set value = '2027-01-07 12:00:00+00'")
  await as(admin); await change(id,'complete')
  await as(recipient); await expect(request(1,'2027-01-10T12:00:00Z',5)).rejects.toThrow('already completed')
 })
 it('permite volver a usar el cupón ilimitado sin duplicar el progreso', async () => {
  await as(recipient); const first=(await request(21,'2027-01-03T12:00:00Z',6)).rows[0].id
  await as(admin); await change(first,'confirm')
  await owner(); await db.exec("update test.clock set value = '2027-01-03 13:00:00+00'")
  await as(admin); await change(first,'complete')
  await as(recipient); const second=(await request(21,'2027-01-04T12:00:00Z',7)).rows[0].id
  await as(admin); await change(second,'confirm')
  await owner(); await db.exec("update test.clock set value = '2027-01-04 13:00:00+00'")
  await as(admin); await change(second,'complete')
  const result=await db.query('select * from public.coupon_completions where coupon_id=21')
  expect(result.rows).toHaveLength(1)
 })
 it('permite cancelar sin consumir el cupón', async () => {
  await as(recipient); const first=(await request(2,'2027-01-05T12:00:00Z',8)).rows[0].id
  await change(first,'cancel')
  expect((await request(2,'2027-01-06T12:00:00Z',9)).rows[0].id).not.toBe(first)
 })
 it('conserva la cita mientras una propuesta espera consentimiento y restringe notificaciones', async () => {
  await as(recipient); const id=(await request(3,'2027-01-12T12:00:00Z',10)).rows[0].id
  await as(admin)
  const adminNotices=await db.query<{id:string}>('select id from public.notifications where request_id=$1 and kind=$2',[id,'request'])
  expect(adminNotices.rows).toHaveLength(1)
  await change(id,'confirm')
  await as(recipient); await change(id,'propose','2027-01-13T12:00:00Z')
  const pending=await db.query<{scheduled_for:Date,proposed_for:Date}>('select scheduled_for,proposed_for from public.coupon_requests where id=$1',[id])
  expect(new Date(pending.rows[0].scheduled_for).toISOString()).toBe('2027-01-12T12:00:00.000Z')
  await expect(change(id,'accept')).rejects.toThrow('action not allowed')
  await expect(db.query('select public.mark_notification_read($1::uuid)',[adminNotices.rows[0].id])).rejects.toThrow('notification not found')
  await as(admin); await change(id,'accept')
  const accepted=await db.query<{scheduled_for:Date,proposed_for:null}>('select scheduled_for,proposed_for from public.coupon_requests where id=$1',[id])
  expect(new Date(accepted.rows[0].scheduled_for).toISOString()).toBe('2027-01-13T12:00:00.000Z')
  expect(accepted.rows[0].proposed_for).toBeNull()
  await db.query('select public.mark_notification_read($1::uuid)',[adminNotices.rows[0].id])
  const read=await db.query<{read_at:Date|null}>('select read_at from public.notifications where id=$1',[adminNotices.rows[0].id])
  expect(read.rows[0].read_at).not.toBeNull()
 })
 it('cuenta experiencias distintas de la destinataria y no solicitudes', async () => {
  await as(recipient)
  expect((await db.query<{count:number}>('select public.get_experience_progress() as count')).rows[0].count).toBe(2)
  const states=await db.query<{coupon_id:number,state:string,already_completed:boolean}>('select * from public.get_coupon_states()')
  expect(states.rows.find(x=>x.coupon_id===1)).toMatchObject({state:'completed',already_completed:true})
  expect(states.rows.find(x=>x.coupon_id===2)).toMatchObject({state:'requested',already_completed:false})
  expect(states.rows.find(x=>x.coupon_id===3)).toMatchObject({state:'confirmed',already_completed:false})
  expect(states.rows.find(x=>x.coupon_id===21)).toMatchObject({state:'available',already_completed:true})
  expect(states.rows.find(x=>x.coupon_id===22)).toMatchObject({state:'available',already_completed:false})
  await as(outsider);await expect(db.query('select public.get_experience_progress()')).rejects.toThrow('not authorized')
  await expect(db.query('select * from public.get_coupon_states()')).rejects.toThrow('not authorized')
 })
})

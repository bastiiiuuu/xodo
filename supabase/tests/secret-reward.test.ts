import { readFile } from 'node:fs/promises'
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
const recipient='00000000-0000-4000-8000-000000000001'
const admin='00000000-0000-4000-8000-000000000002'
const outsider='00000000-0000-4000-8000-000000000003'
let db:PGlite
async function as(user:string) { await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${user}',false)`) }
async function owner(){ await db.exec('reset role') }
async function completeThrough(last:number) {
  for(let n=1;n<=last;n++) {
    const key=`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`
    await db.query(`insert into public.coupon_requests(id,coupon_id,recipient_id,scheduled_for,originally_requested_for,status,idempotency_key)
      values($1,$2,$3,'2027-01-01','2027-01-01','completed',$1)`,[key,n,recipient])
    await db.query('insert into public.coupon_completions(coupon_id,first_request_id) values($1,$2)',[n,key])
  }
}
beforeAll(async()=>{
  db=new PGlite()
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
    grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`)
  for(const name of ['202612230001_coupon_core.sql','202612230002_proposals_notifications.sql','202612230003_secret_reward.sql'])
    await db.exec(await readFile(`supabase/migrations/${name}`,'utf8'))
  await db.exec(`insert into auth.users values('${recipient}'),('${admin}'),('${outsider}');
    insert into public.user_roles(user_id,role) values('${recipient}','recipient'),('${admin}','admin');`)
  await db.exec(await readFile('supabase/seed.sql','utf8'))
},30000)
beforeEach(async()=>{
  await owner(); await db.exec('delete from public.notifications; delete from public.secret_unlocks; delete from public.secret_discoveries; delete from public.coupon_completions; delete from public.coupon_requests; delete from public.secret_reward')
  await as(admin); await db.query('select public.set_secret_reward($1)', ['Contenido privado de prueba'])
})
afterAll(async()=>{await db?.close()})

describe('Protección del momento secreto',()=>{
  it('no expone contenido ni configuración a personas sin autorización',async()=>{
    await as(outsider)
    await expect(db.query('select public.read_secret_reward()')).rejects.toThrow('not authorized')
    await expect(db.query("select public.set_secret_reward('intruso')")).rejects.toThrow('not authorized')
    await expect(db.query('select * from public.secret_reward')).rejects.toThrow()
    await as(recipient)
    await expect(db.query('select public.read_secret_reward()')).rejects.toThrow('not authorized')
    await expect(db.query('select * from public.secret_reward')).rejects.toThrow()
  })
  it('exige descubrirlo y completar las 30 experiencias, con descubrimiento primero',async()=>{
    await as(recipient); await db.query('select public.discover_secret()')
    await owner(); await completeThrough(29)
    await as(recipient)
    expect((await db.query('select * from public.secret_progress()')).rows[0]).toMatchObject({discovered:true,completed:29,unlocked:false})
    await expect(db.query('select public.read_secret_reward()')).rejects.toThrow('not authorized')
    await owner(); await completeThroughLast()
    await as(recipient)
    expect((await db.query<{value:string}>('select public.read_secret_reward() as value')).rows[0].value).toBe('Contenido privado de prueba')
    await db.query('select public.discover_secret()')
    await as(admin)
    expect((await db.query("select id from public.notifications where kind='secret_unlocked'")).rows).toHaveLength(1)
  })
  it('también desbloquea cuando el descubrimiento ocurre después del último momento',async()=>{
    await owner(); await completeThrough(30)
    await as(recipient)
    expect((await db.query('select * from public.secret_progress()')).rows[0]).toMatchObject({discovered:false,completed:30,unlocked:false})
    await expect(db.query('select public.read_secret_reward()')).rejects.toThrow('not authorized')
    await db.query('select public.discover_secret()')
    expect((await db.query('select * from public.secret_progress()')).rows[0]).toMatchObject({discovered:true,completed:30,unlocked:true})
    expect((await db.query<{value:string}>('select public.read_secret_reward() as value')).rows[0].value).toBe('Contenido privado de prueba')
  })
})
async function completeThroughLast(){
  const key='00000000-0000-4000-8000-000000000030'
  await db.query(`insert into public.coupon_requests(id,coupon_id,recipient_id,scheduled_for,originally_requested_for,status,idempotency_key)
    values($1,30,$2,'2027-01-01','2027-01-01','completed',$1)`,[key,recipient])
  await db.query('insert into public.coupon_completions(coupon_id,first_request_id) values(30,$1)',[key])
}

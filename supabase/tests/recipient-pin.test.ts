import {readFile} from 'node:fs/promises'
import {beforeAll,afterAll,describe,it,expect} from 'vitest'
import {PGlite} from '@electric-sql/pglite'
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto'
let db:PGlite
const recipient='00000000-0000-4000-8000-000000000001',admin='00000000-0000-4000-8000-000000000002',outsider='00000000-0000-4000-8000-000000000003'
async function as(id:string){await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${id}',false)`)}
async function check(pin:string){return (await db.query<{result:string}>('select public.verify_recipient_pin($1) as result',[pin])).rows[0].result}
beforeAll(async()=>{
 db=new PGlite({extensions:{pgcrypto}})
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
 create schema test;create table test.clock(value timestamptz);insert into test.clock values('2027-01-01T00:00:00Z');
 create function test.now() returns timestamptz language sql stable as $$select value from test.clock$$`)
 for(const file of ['202612230001_coupon_core.sql','202612230005_catalog_admin.sql','202612230010_recipient_pin.sql'])
  await db.exec((await readFile(`supabase/migrations/${file}`,'utf8')).replaceAll('now()','test.now()'))
 await db.exec(`insert into auth.users values('${recipient}'),('${admin}'),('${outsider}');insert into public.user_roles(user_id,role) values('${recipient}','recipient'),('${admin}','admin')`)
},30000)
afterAll(async()=>{await db?.close()})
describe('PIN de interacción',()=>{
 it('requiere roles y no expone los hashes ni registros',async()=>{
  await as(outsider);await expect(check('0000')).rejects.toThrow('not authorized')
  await as(recipient);await expect(db.query('select * from public.recipient_pin')).rejects.toThrow()
  await expect(db.query("select public.set_recipient_pin('0000')")).rejects.toThrow('not authorized')
  expect(await check('0000')).toBe('not_configured')
 })
 it('almacena un hash y limita intentos fallidos con bloqueo persistente',async()=>{
  await as(admin);await expect(db.query("select public.set_recipient_pin('12ab')")).rejects.toThrow('invalid format')
  await db.query('select public.set_recipient_pin($1)',['2468'])
  await db.exec('reset role');const row=(await db.query<{pin_hash:string}>('select pin_hash from public.recipient_pin')).rows[0]
  expect(row.pin_hash).not.toContain('2468');expect(row.pin_hash).toMatch(/^\$2/)
  await as(recipient)
  for(let i=0;i<4;i++)expect(await check('0000')).toBe('invalid')
  expect(await check('0000')).toBe('locked');expect(await check('2468')).toBe('locked')
  await db.exec("reset role; update test.clock set value='2027-01-01T00:16:00Z'")
  await as(recipient);expect(await check('2468')).toBe('ok');expect(await check('0000')).toBe('invalid');expect(await check('2468')).toBe('ok')
 })
})

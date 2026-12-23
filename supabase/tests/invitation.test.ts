import {readFile} from 'node:fs/promises'
import {beforeAll,afterAll,describe,it,expect} from 'vitest'
import {PGlite} from '@electric-sql/pglite'
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto'
const admin='00000000-0000-4000-8000-000000000001',recipient='00000000-0000-4000-8000-000000000002',outsider='00000000-0000-4000-8000-000000000003',unverified='00000000-0000-4000-8000-000000000004'
let db:PGlite
async function as(id:string){await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${id}',false)`)}
async function issue(){return (await db.query<{token:string}>('select public.issue_recipient_invitation() as token')).rows[0].token}
async function redeem(token:string){return (await db.query<{result:string}>('select public.redeem_recipient_invitation($1) as result',[token])).rows[0].result}
beforeAll(async()=>{
 db=new PGlite({extensions:{pgcrypto}})
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
 create schema test;create table test.clock(value timestamptz);insert into test.clock values('2027-01-01T00:00:00Z');
 create function test.now() returns timestamptz language sql stable as $$select value from test.clock$$`)
 for(const file of ['202612230001_coupon_core.sql','202612230005_catalog_admin.sql','202612230010_recipient_pin.sql','202612230011_recipient_invitation.sql'])
  await db.exec((await readFile(`supabase/migrations/${file}`,'utf8')).replaceAll('now()','test.now()'))
 await db.exec(`insert into auth.users values('${admin}',test.now()),('${recipient}',test.now()),('${outsider}',test.now()),('${unverified}',null);insert into public.user_roles(user_id,role) values('${admin}','admin')`)
},30000)
afterAll(async()=>{await db?.close()})
describe('invitación de destinataria',()=>{
 it('requiere administrador y cuenta con correo confirmado',async()=>{
  await as(outsider);await expect(issue()).rejects.toThrow('not authorized');await expect(db.query('select * from public.recipient_invitations')).rejects.toThrow()
  await as(unverified);await expect(redeem('a'.repeat(64))).rejects.toThrow('confirmed account required')
 })
 it('revoca enlaces anteriores, caduca y limita intentos',async()=>{
  await as(admin);const old=await issue();const expired=await issue();expect(old).not.toBe(expired);expect(old).toMatch(/^[0-9a-f]{64}$/)
  await as(outsider);expect(await redeem(old)).toBe('invalid')
  await db.exec("reset role;update test.clock set value='2027-01-02T00:01:00Z'");await as(outsider)
  expect(await redeem(expired)).toBe('invalid')
  for(let i=0;i<2;i++)expect(await redeem('a'.repeat(64))).toBe('invalid')
  expect(await redeem('a'.repeat(64))).toBe('locked')
  await as(admin);const fresh=await issue();await as(outsider);expect(await redeem(fresh)).toBe('locked')
 })
 it('canjea una vez y evita reemplazar la destinataria',async()=>{
  await as(admin);const token=await issue()
  await as(recipient);expect(await redeem(token)).toBe('ok');expect(await redeem(token)).toBe('unavailable')
  await db.exec("reset role;update test.clock set value='2027-01-02T00:17:00Z'")
  await as(outsider);expect(await redeem(token)).toBe('unavailable')
  await as(admin);await expect(issue()).rejects.toThrow('recipient already linked')
  await db.exec('reset role');const stored=await db.query<{digest:string}>("select encode(token_digest,'hex') as digest from public.recipient_invitations where used_by=$1",[recipient])
  expect(stored.rows[0].digest).not.toBe(token)
 })
})

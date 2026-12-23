import {readFile} from 'node:fs/promises'
import {beforeAll,afterAll,describe,it,expect} from 'vitest'
import {PGlite} from '@electric-sql/pglite'
let db:PGlite
const recipient='00000000-0000-4000-8000-000000000001',admin='00000000-0000-4000-8000-000000000002',outsider='00000000-0000-4000-8000-000000000003'
async function as(id:string){await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${id}',false)`)}
beforeAll(async()=>{
 db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated`)
 await db.exec(await readFile('supabase/migrations/202612230001_coupon_core.sql','utf8'))
 await db.exec(await readFile('supabase/migrations/202612230007_intro_preferences.sql','utf8'))
 await db.exec(await readFile('supabase/migrations/202612230018_avatar_preferences.sql','utf8'))
 await db.exec(`insert into auth.users values('${recipient}'),('${admin}'),('${outsider}');insert into public.user_roles(user_id,role) values('${recipient}','recipient'),('${admin}','admin')`)
},30000)
afterAll(async()=>{await db?.close()})
describe('preferencia de introducción',()=>{
 it('está aislada y solo la destinataria puede modificarla',async()=>{
  await as(outsider);await expect(db.query('select public.get_intro_seen()')).rejects.toThrow('not authorized')
  await as(admin);await expect(db.query('select public.mark_intro_seen()')).rejects.toThrow('not authorized')
  await as(recipient);await expect(db.query('select * from public.user_preferences')).rejects.toThrow()
  expect((await db.query<{seen:boolean}>('select public.get_intro_seen() as seen')).rows[0].seen).toBe(false)
  await db.query('select public.mark_intro_seen()');await db.query('select public.mark_intro_seen()')
  expect((await db.query<{seen:boolean}>('select public.get_intro_seen() as seen')).rows[0].seen).toBe(true)
 })
 it('permite elegir avatar solo a la destinataria y conserva la preferencia de introducción',async()=>{
  await as(outsider);await expect(db.query('select * from public.get_avatar_preferences()')).rejects.toThrow('not authorized')
  await as(admin);await expect(db.query("select public.set_avatar_preferences('cat','rose',true)")).rejects.toThrow('not authorized')
  await as(recipient)
  await expect(db.query("select public.set_avatar_preferences('invalid','rose',true)")).rejects.toThrow('invalid avatar')
  await db.query("select public.set_avatar_preferences('cat','rose',true)")
  expect((await db.query('select * from public.get_avatar_preferences()')).rows[0]).toEqual({avatar_style:'cat',avatar_background:'rose',avatar_festive:true})
  expect((await db.query<{seen:boolean}>('select public.get_intro_seen() as seen')).rows[0].seen).toBe(true)
 })
})

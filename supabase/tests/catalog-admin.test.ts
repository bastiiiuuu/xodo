import {readFile} from 'node:fs/promises'
import {beforeAll,afterAll,describe,it,expect} from 'vitest'
import {PGlite} from '@electric-sql/pglite'
let db:PGlite
const admin='00000000-0000-4000-8000-000000000001',recipient='00000000-0000-4000-8000-000000000002'
async function as(id:string){await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${id}',false)`)}
async function edit(revision:number,name='Un nuevo nombre',hours=48){return db.query(`select * from public.edit_coupon(1::smallint,$1,$2,'Una experiencia','Salidas',$3)`,[revision,name,hours])}
beforeAll(async()=>{
 db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated`)
 await db.exec(await readFile('supabase/migrations/202612230001_coupon_core.sql','utf8'))
 await db.exec(await readFile('supabase/migrations/202612230005_catalog_admin.sql','utf8'))
 await db.exec(`insert into auth.users values('${admin}'),('${recipient}');insert into public.user_roles(user_id,role) values('${admin}','admin'),('${recipient}','recipient')`)
 await db.exec(await readFile('supabase/seed.sql','utf8'))
},30000)
afterAll(async()=>{await db?.close()})
describe('edición administrativa del catálogo',()=>{
 it('rechaza cambios y lectura de auditoría por una destinataria',async()=>{
  await as(recipient);await expect(edit(1)).rejects.toThrow('not authorized')
  expect((await db.query('select * from public.audit_logs')).rows).toHaveLength(0)
  await expect(db.query("update public.coupons set name='alterado' where id=1")).rejects.toThrow()
 })
 it('valida contenido y no guarda cambios ni auditoría inválidos',async()=>{
  await as(admin);await expect(edit(1,'   ')).rejects.toThrow('invalid coupon data')
  await expect(edit(1,'Válido',-1)).rejects.toThrow('invalid coupon data')
  expect((await db.query('select * from public.audit_logs')).rows).toHaveLength(0)
 })
 it('guarda solo la versión esperada, registra el cambio y conserva uso ilimitado',async()=>{
  await as(admin);const result=await edit(1,'  Un nuevo nombre  ',72)
  expect(result.rows[0]).toMatchObject({name:'Un nuevo nombre',notice_hours:72,revision:2,unlimited:false})
  await expect(edit(1,'Cambio obsoleto')).rejects.toThrow('coupon changed or not found')
  const logs=await db.query<{action:string,entity_id:string}>('select action,entity_id from public.audit_logs')
  expect(logs.rows).toEqual([{action:'coupon.edit',entity_id:'1'}])
  expect((await db.query<{unlimited:boolean}>('select unlimited from public.coupons where id=21')).rows[0].unlimited).toBe(true)
  await as(recipient);expect((await db.query<{name:string}>('select name from public.coupons where id=1')).rows[0].name).toBe('Un nuevo nombre')
 })
})

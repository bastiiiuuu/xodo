import {readFile} from 'node:fs/promises'
import {beforeAll,afterAll,describe,it,expect} from 'vitest'
import {PGlite} from '@electric-sql/pglite'
const admin='00000000-0000-4000-8000-000000000001',recipient='00000000-0000-4000-8000-000000000002',outsider='00000000-0000-4000-8000-000000000003'
let db:PGlite
async function as(id:string){await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${id}',false)`)}
async function owner(){await db.exec('reset role')}
async function reserve(section:string,coupon:number|null,hash:string){return (await db.query<{id:string,object_path:string}>(`select * from public.reserve_media($1,$2::smallint,'image/jpeg',123,$3,'')`,[section,coupon,hash])).rows[0]}
beforeAll(async()=>{
 db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb,unique(bucket_id,name));
 alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant select,insert,delete on storage.objects to authenticated;`)
 await db.exec(await readFile('supabase/migrations/202612230001_coupon_core.sql','utf8'))
 await db.exec(await readFile('supabase/migrations/202612230004_private_media.sql','utf8'))
 await db.exec(await readFile('supabase/migrations/202612230005_catalog_admin.sql','utf8'))
 await db.exec(await readFile('supabase/migrations/202612230006_media_edit.sql','utf8'))
 await db.exec(`insert into auth.users values('${admin}'),('${recipient}'),('${outsider}');insert into public.user_roles(user_id,role) values('${admin}','admin'),('${recipient}','recipient')`)
 await db.exec(await readFile('supabase/seed.sql','utf8'))
},30000)
afterAll(async()=>{await db?.close()})
describe('políticas de fotografías privadas',()=>{
 it('exige rol, restringe secciones y requiere experiencia completada para álbum',async()=>{
  await as(outsider);await expect(reserve('intro',null,'a'.repeat(64))).rejects.toThrow('not authorized')
  await as(recipient);await expect(reserve('intro',null,'a'.repeat(64))).rejects.toThrow('not authorized')
  await expect(reserve('album',1,'a'.repeat(64))).rejects.toThrow('experience must be completed')
 })
 it('permite cargar solo rutas reservadas y no publica archivos antes de verificar tamaño y tipo',async()=>{
  await as(admin);const asset=await reserve('intro',null,'b'.repeat(64))
  await expect(db.query(`insert into storage.objects(bucket_id,name,metadata) values('xodo-private','other/path','{}')`)).rejects.toThrow()
  await db.query(`insert into storage.objects(bucket_id,name,metadata) values('xodo-private',$1,$2::jsonb)`,[asset.object_path,JSON.stringify({mimetype:'image/png',size:123})])
  await expect(db.query('select public.publish_media($1)',[asset.id])).rejects.toThrow('does not match')
  await as(recipient);expect((await db.query('select * from public.media_assets where id=$1',[asset.id])).rows).toHaveLength(0)
  expect((await db.query('select * from storage.objects where name=$1',[asset.object_path])).rows).toHaveLength(0)
  await owner();await db.query("update storage.objects set metadata=$2::jsonb where name=$1",[asset.object_path,JSON.stringify({mimetype:'image/jpeg',size:123})])
  await as(admin);await db.query('select public.publish_media($1)',[asset.id]);await db.query('select public.publish_media($1)',[asset.id])
  await as(recipient);expect((await db.query('select * from storage.objects where name=$1',[asset.object_path])).rows).toHaveLength(1)
  await expect(db.query('select public.forget_media($1)',[asset.id])).rejects.toThrow('not authorized')
  await as(admin);await expect(db.query('select public.forget_media($1)',[asset.id])).rejects.toThrow('remove storage object first')
  await db.query('delete from storage.objects where name=$1',[asset.object_path]);await db.query('select public.forget_media($1)',[asset.id])
 })
 it('permite a la destinataria agregar fotos a una experiencia terminada y rechaza duplicados',async()=>{
  await owner();await db.exec(`insert into public.coupon_requests(id,coupon_id,recipient_id,scheduled_for,originally_requested_for,status,idempotency_key)
   values('00000000-0000-4000-8000-000000000010',1,'${recipient}','2027-01-01','2027-01-01','completed','00000000-0000-4000-8000-000000000010');
   insert into public.coupon_completions(coupon_id,first_request_id) values(1,'00000000-0000-4000-8000-000000000010')`)
  await as(recipient);const asset=await reserve('album',1,'c'.repeat(64))
  await expect(reserve('album',1,'c'.repeat(64))).rejects.toThrow('media_exact_duplicate')
  await db.query(`insert into storage.objects(bucket_id,name,metadata) values('xodo-private',$1,$2::jsonb)`,[asset.object_path,JSON.stringify({mimetype:'image/jpeg',size:123})])
  await db.query('select public.publish_media($1)',[asset.id])
  await db.query('select public.edit_media($1,1,$2,2)',[asset.id,'Recuerdo favorito'])
  await expect(db.query('select public.edit_media($1,1,$2,1)',[asset.id,'Texto obsoleto'])).rejects.toThrow('media changed')
  await as(admin);expect((await db.query('select * from public.media_assets where id=$1',[asset.id])).rows).toHaveLength(1)
  const intro=await reserve('intro',null,'d'.repeat(64))
  await as(recipient);await expect(db.query('select public.edit_media($1,1,$2,0)',[intro.id,'intruso'])).rejects.toThrow('not authorized')
 })
})

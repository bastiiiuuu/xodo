import {readFile} from 'node:fs/promises'
import {beforeAll,afterAll,describe,it,expect} from 'vitest'
import {PGlite} from '@electric-sql/pglite'
let db:PGlite
const admin='00000000-0000-4000-8000-000000000001',recipient='00000000-0000-4000-8000-000000000002',outsider='00000000-0000-4000-8000-000000000003'
async function as(id:string){await db.exec(`set role authenticated;select set_config('request.jwt.claim.sub','${id}',false)`)}
async function reserve(title:string){return (await db.query<{id:string;object_path:string}>("select * from public.reserve_music($1,'audio/mpeg',123)",[title])).rows[0]}
beforeAll(async()=>{
 db=new PGlite();await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb,unique(bucket_id,name));
 alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant select,insert,delete on storage.objects to authenticated`)
 for(const file of ['202612230001_coupon_core.sql','202612230007_intro_preferences.sql','202612230015_music.sql'])await db.exec(await readFile(`supabase/migrations/${file}`,'utf8'))
 await db.exec(`insert into auth.users values('${admin}'),('${recipient}'),('${outsider}');insert into public.user_roles(user_id,role) values('${admin}','admin'),('${recipient}','recipient')`)
},30000)
afterAll(async()=>{await db?.close()})
describe('música privada',()=>{
 it('requiere administrador y no expone pistas pendientes',async()=>{
  await as(outsider);await expect(reserve('Pista')).rejects.toThrow('not authorized')
  await as(recipient);await expect(reserve('Pista')).rejects.toThrow('not authorized')
  await as(admin);const item=await reserve('Primera')
  await expect(db.query('select public.activate_music($1)',[item.id])).rejects.toThrow('does not match')
  await db.query("insert into storage.objects(bucket_id,name,metadata) values('xodo-audio',$1,$2::jsonb)",[item.object_path,JSON.stringify({mimetype:'audio/mpeg',size:123})])
  await as(recipient);expect((await db.query('select * from public.music_tracks')).rows).toHaveLength(0)
  expect((await db.query('select * from storage.objects where name=$1',[item.object_path])).rows).toHaveLength(0)
  await as(admin);await db.query('select public.activate_music($1)',[item.id])
  await as(recipient);expect((await db.query('select * from public.music_tracks')).rows).toHaveLength(1)
  expect((await db.query('select * from storage.objects where name=$1',[item.object_path])).rows).toHaveLength(1)
 })
 it('activa una sola pista y exige eliminar el archivo antes del registro',async()=>{
  await as(admin);const next=await reserve('Segunda')
  await db.query("insert into storage.objects(bucket_id,name,metadata) values('xodo-audio',$1,$2::jsonb)",[next.object_path,JSON.stringify({mimetype:'audio/mpeg',size:123})])
  await db.query('select public.activate_music($1)',[next.id])
  expect((await db.query('select * from public.music_tracks where active')).rows).toHaveLength(1)
  await expect(db.query('select public.forget_music($1)',[next.id])).rejects.toThrow('remove storage object first')
  await db.query('delete from storage.objects where name=$1',[next.object_path]);await db.query('select public.forget_music($1)',[next.id])
 })
 it('guarda preferencias independientes sin alterar la introducción',async()=>{
  await as(recipient);await db.query('select public.mark_intro_seen()');await db.query('select public.set_audio_settings(0.3,true)')
  expect((await db.query('select * from public.get_audio_settings()')).rows[0]).toMatchObject({volume:'0.300',muted:true})
  expect((await db.query<{seen:boolean}>('select public.get_intro_seen() as seen')).rows[0].seen).toBe(true)
  await expect(db.query('select public.set_audio_settings(1.2,false)')).rejects.toThrow('invalid settings')
  await as(admin);expect((await db.query('select * from public.get_audio_settings()')).rows[0]).toMatchObject({muted:false})
 })
})

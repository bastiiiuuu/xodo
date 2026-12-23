import {readdir,readFile} from 'node:fs/promises'
import {describe,it,expect} from 'vitest'
import {PGlite} from '@electric-sql/pglite'
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto'

describe('migraciones completas desde una base vacía simulada',()=>{
 it('aplica todos los archivos en orden y conserva privilegios mínimos',async()=>{
  const db=new PGlite({extensions:{pgcrypto}})
  try{
   await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
    create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb,unique(bucket_id,name));
    alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant select,insert,delete on storage.objects to authenticated;
    create schema test;create table test.clock(value timestamptz);insert into test.clock values('2027-01-02T12:00:00Z');
    create function test.now() returns timestamptz language sql stable as $$select value from test.clock$$`)
   const files=(await readdir('supabase/migrations')).filter(name=>name.endsWith('.sql')).sort()
   expect(files.length).toBeGreaterThanOrEqual(15)
   for(const file of files){try{await db.exec((await readFile(`supabase/migrations/${file}`,'utf8')).replaceAll('now()','test.now()'))}catch(error){throw new Error(`Falló ${file}`,{cause:error})}}
   const seed=await readFile('supabase/seed.sql','utf8');await db.exec(seed);await db.exec(seed)
   const counts=await db.query<{count:number;unlimited:number}>('select count(*)::integer as count,count(*) filter(where unlimited)::integer as unlimited from public.coupons')
   expect(counts.rows[0]).toEqual({count:30,unlimited:1})
   const checks=await db.query<{public_buckets:number;unprotected:number}>(`select (select count(*)::int from storage.buckets where public) as public_buckets,
    (select count(*)::int from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity) as unprotected`)
   expect(checks.rows[0]).toEqual({public_buckets:0,unprotected:0})
   await db.exec('set role anon')
   await expect(db.query('select * from public.coupons')).rejects.toThrow()
   await db.exec(`reset role;insert into auth.users values('00000000-0000-4000-8000-000000000001',test.now()),('00000000-0000-4000-8000-000000000002',test.now());
    insert into public.user_roles(user_id,role) values('00000000-0000-4000-8000-000000000001','admin');
    set role authenticated;select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false)`)
   await db.query("select public.set_recipient_pin('2468')")
   const invitation=(await db.query<{token:string}>('select public.issue_recipient_invitation() as token')).rows[0].token
   await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false)")
   expect((await db.query<{result:string}>('select public.redeem_recipient_invitation($1) as result',[invitation])).rows[0].result).toBe('ok')
   expect((await db.query<{result:string}>("select public.verify_recipient_pin('2468') as result")).rows[0].result).toBe('ok')
   const request=(await db.query<{id:string}>("select (public.request_coupon(1::smallint,'2027-01-05T12:00:00Z','00000000-0000-4000-8000-000000000010')).id")).rows[0].id
   await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false)")
   await db.query("select public.update_coupon_request($1,'confirm')",[request])
   expect((await db.query('select * from public.notification_jobs where request_id=$1',[request])).rows).toHaveLength(4)
   await db.exec('reset role')
   await db.query("update public.coupon_requests set status='completed' where id=$1",[request])
   await db.query('insert into public.coupon_completions(coupon_id,first_request_id) values(1,$1)',[request])
   await db.exec("set role authenticated;select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false)")
   const photo=(await db.query<{id:string;object_path:string}>("select * from public.reserve_media('album',1::smallint,'image/jpeg',3,$1,'')",['a'.repeat(64)])).rows[0]
   await db.query("insert into storage.objects(bucket_id,name,metadata) values('xodo-private',$1,$2::jsonb)",[photo.object_path,JSON.stringify({mimetype:'image/jpeg',size:3})])
   await db.query('select public.publish_media($1)',[photo.id])
   await db.query('select public.publish_media($1)',[photo.id])
   await db.query('select public.set_album_cover($1)',[photo.id])
   expect((await db.query<{is_cover:boolean}>('select is_cover from public.media_assets where id=$1',[photo.id])).rows[0].is_cover).toBe(true)
   const second=(await db.query<{id:string;object_path:string}>("select * from public.reserve_media('album',1::smallint,'image/jpeg',3,$1,'')",['b'.repeat(64)])).rows[0]
   await db.query("insert into storage.objects(bucket_id,name,metadata) values('xodo-private',$1,$2::jsonb)",[second.object_path,JSON.stringify({mimetype:'image/jpeg',size:3})])
   await db.query('select public.publish_media($1)',[second.id])
   await db.query('select public.set_album_cover($1)',[second.id])
   expect((await db.query('select id from public.media_assets where coupon_id=1 and is_cover')).rows).toEqual([{id:second.id}])
   await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false)")
   expect((await db.query("select * from public.notifications where kind='album_photo' and request_id=$1",[request])).rows).toHaveLength(2)
  }finally{await db.close()}
 },30000)
})

// Explicit opt-in integration test. Uses disposable accounts and removes its own fixtures.
import {createClient} from '@supabase/supabase-js'
import {randomUUID,randomBytes,createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const {XODO_TEST_URL:url,XODO_TEST_ANON:anon,XODO_TEST_SERVICE:service}=process.env
if(!url||!anon||!service)throw new Error('Missing test environment')
const options={auth:{persistSession:false,autoRefreshToken:false}}
const privileged=createClient(url,service,options)
const users=[],suffix=randomUUID(),password=randomBytes(24).toString('base64url'),clients={}
let objectPath='',assetId=''
const check=(result,label)=>{if(result.error)throw new Error(`${label}: ${result.error.message}`);return result.data}
function runSql(sql){
 const tempDir=mkdtempSync(join(tmpdir(),'xodo-smoke-'))
 try{
  const file=join(tempDir,'fixture.sql')
  writeFileSync(file,sql)
  execFileSync('cmd.exe',['/c','npx.cmd','--yes','supabase','db','query','--remote','--file',file,'--yes'],{stdio:'ignore'})
 }finally{rmSync(tempDir,{recursive:true,force:true})}
}
try{
 runSql(`do $$begin if exists(select 1 from public.user_roles) or exists(select 1 from public.recipient_invitations) then raise exception 'Integration test requires a clean project'; end if; end$$;`)
 for(const role of ['admin','recipient','outsider']){
  const email=`xodo-${role}-${suffix}@example.com`
  const data=check(await privileged.auth.admin.createUser({email,password,email_confirm:true}),`create ${role}`)
  users.push({id:data.user.id,email,role})
 }
 runSql(`insert into public.user_roles(user_id,role) values ('${users[0].id}','admin');`)
 for(const user of users){
  const client=createClient(url,anon,options)
  check(await client.auth.signInWithPassword({email:user.email,password}),`sign in ${user.role}`)
  clients[user.role]=client
 }
 const outsiderRows=check(await clients.outsider.from('coupons').select('id'),'outsider catalog')
 assert.equal(outsiderRows.length,0,'unlinked account sees catalog')
 assert.ok((await clients.outsider.rpc('issue_recipient_invitation')).error,'unlinked account can issue an invitation')
 assert.equal(check(await clients.admin.from('coupons').select('id'),'admin catalog').length,30)
 assert.equal(check(await clients.recipient.from('coupons').select('id'),'unlinked recipient catalog').length,0)
 const invitation=check(await clients.admin.rpc('issue_recipient_invitation'),'issue invitation')
 assert.equal(check(await clients.recipient.rpc('redeem_recipient_invitation',{p_token:invitation}),'redeem invitation'),'ok')
 assert.equal(check(await clients.outsider.rpc('redeem_recipient_invitation',{p_token:invitation}),'reuse invitation'),'unavailable')
 assert.equal(check(await clients.recipient.from('coupons').select('id'),'recipient catalog').length,30)
 const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a6XQAAAAASUVORK5CYII=','base64')
 const hash=createHash('sha256').update(image).digest('hex')
 const asset=check(await clients.admin.rpc('reserve_media',{p_section:'home',p_coupon_id:null,p_mime:'image/png',p_size:image.length,p_hash:hash,p_caption:'Prueba temporal'}),'reserve image')
 objectPath=asset.object_path;assetId=asset.id
 assert.ok((await clients.outsider.storage.from('xodo-private').createSignedUrl(objectPath,60)).error,'unlinked account can sign pending image')
 check(await clients.admin.storage.from('xodo-private').upload(objectPath,image,{contentType:'image/png'}),'upload image')
 assert.ok((await clients.recipient.storage.from('xodo-private').createSignedUrl(objectPath,60)).error,'recipient can sign pending image')
 check(await clients.admin.rpc('publish_media',{p_asset_id:assetId}),'publish image')
 const signed=check(await clients.recipient.storage.from('xodo-private').createSignedUrl(objectPath,60),'sign published image')
 const response=await fetch(signed.signedUrl)
 assert.equal(response.status,200,'recipient cannot download published image')
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),image)
 assert.ok((await clients.outsider.storage.from('xodo-private').createSignedUrl(objectPath,60)).error,'unlinked account can sign published image')
 console.log('Auth, invitation, catalog access, private image upload and recipient download passed.')
}finally{
 if(objectPath){
  const removed=await privileged.storage.from('xodo-private').remove([objectPath])
  if(removed.error){console.error('Test object cleanup failed:',removed.error.message);process.exitCode=1}
 }
 if(assetId){
  const removed=await clients.admin.rpc('forget_media',{p_asset_id:assetId})
  if(removed.error){console.error('Test metadata cleanup failed:',removed.error.message);process.exitCode=1}
 }
 if(users.length){
  try{
   const ids=users.map(u=>`'${u.id}'`).join(',')
   runSql(`delete from public.recipient_invitations where issued_by in (${ids}); delete from public.audit_logs where actor_id in (${ids});`)
  }catch{console.error('Test invitation/audit cleanup failed');process.exitCode=1}
 }
 for(const user of users){
  const removed=await privileged.auth.admin.deleteUser(user.id)
  if(removed.error){console.error('Test user cleanup failed:',removed.error.message);process.exitCode=1}
 }
}

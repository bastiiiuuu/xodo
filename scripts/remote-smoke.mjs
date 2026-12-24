// Explicit opt-in integration test. Uses disposable accounts and removes its own fixtures.
import {createClient} from '@supabase/supabase-js'
import {randomUUID,randomBytes,createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from '@playwright/test'
import {createServer} from 'vite'
const isolated=process.argv.includes('--local-ci')
if(isolated){
 if(process.env.GITHUB_ACTIONS!=='true'||process.platform!=='linux')throw Error('Expected a disposable Linux runner')
 const local=JSON.parse(execFileSync('npx',['--yes','supabase@3.8.0','status','-o','json'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}))
 if(local.API_URL!=='http://127.0.0.1:54321'||!local.ANON_KEY||!local.SERVICE_ROLE_KEY)throw Error('Local Supabase unavailable')
 process.env.XODO_TEST_URL=local.API_URL
 process.env.XODO_TEST_ANON=local.ANON_KEY
 process.env.XODO_TEST_SERVICE=local.SERVICE_ROLE_KEY
}
const {XODO_TEST_URL:url,XODO_TEST_ANON:anon,XODO_TEST_SERVICE:service}=process.env
if(!url||!anon||!service)throw new Error('Missing test environment')
const options={auth:{persistSession:false,autoRefreshToken:false}}
const privileged=createClient(url,service,options)
const users=[],suffix=randomUUID(),password=randomBytes(24).toString('base64url'),clients={}
let objectPath='',assetId='',browser,server,pinCreated=false
const check=(result,label)=>{if(result.error)throw new Error(`${label}: ${result.error.message}`);return result.data}
function runSql(sql){
 if(isolated){
  return execFileSync('docker',['exec','-i','supabase_db_xodo-ci','psql','-XqAt','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{input:sql,encoding:'utf8',stdio:['pipe','pipe','inherit']}).trim()
 }
 const tempDir=mkdtempSync(join(tmpdir(),'xodo-smoke-'))
 try{
  const file=join(tempDir,'fixture.sql')
  writeFileSync(file,sql)
  execFileSync('cmd.exe',['/c','npx.cmd','--yes','supabase','db','query','--remote','--file',file,'--yes'],{stdio:'ignore'})
 }finally{rmSync(tempDir,{recursive:true,force:true})}
}
try{
 runSql(`do $$begin if exists(select 1 from public.user_roles) or exists(select 1 from public.recipient_invitations) or exists(select 1 from public.recipient_pin) then raise exception 'Integration test requires a clean project'; end if; end$$;`)
 for(const role of ['admin','recipient','outsider']){
  const email=`xodo-${role}-${suffix}@example.com`
  const data=check(await privileged.auth.admin.createUser({email,password,email_confirm:true}),`create ${role}`)
  users.push({id:data.user.id,email,role})
 }
 runSql(`insert into public.user_roles(user_id,role) values ('${users[0].id}','admin');`)
 if(isolated){
  // The album and reminder tests require an administrator but no linked recipient.
  for(const name of ['album-notification','avatar-smoke','pin-media-smoke','push-queue','push-tickets','reminder-smoke','rls-smoke']){
   const sql=readFileSync(new URL('../supabase/tests/remote-'+name+'.sql',import.meta.url),'utf8')
   const output=runSql(sql)
   if(sql.includes('fixtures_rolled_back'))assert.equal(output.split('\n').at(-1),'t',name+' rollback check')
   assert.equal(runSql('select count(*) from auth.users'),String(users.length),name+' left test accounts')
   assert.equal(runSql('select count(*) from public.user_roles'),'1',name+' changed the role assignments')
   console.log('Passed SQL integration:',name)
  }
 }
 for(const user of users){
  const client=createClient(url,anon,options)
  check(await client.auth.signInWithPassword({email:user.email,password}),`sign in ${user.role}`)
  clients[user.role]=client
 }
 const outsiderRows=check(await clients.outsider.from('coupons').select('id'),'outsider catalog')
 assert.equal(outsiderRows.length,0,'unlinked account sees catalog')
 assert.ok((await clients.outsider.rpc('issue_recipient_invitation')).error,'unlinked account can issue an invitation')
 assert.equal(check(await clients.admin.from('coupons').select('id'),'admin catalog').length,30)
 check(await clients.admin.rpc('set_recipient_pin',{p_pin:'2468'}),'configure test PIN');pinCreated=true
 assert.equal(check(await clients.recipient.from('coupons').select('id'),'unlinked recipient catalog').length,0)
 const invitation=check(await clients.admin.rpc('issue_recipient_invitation'),'issue invitation')
 process.env.VITE_ENABLE_PRIVATE_BETA='true'
 process.env.VITE_SUPABASE_URL=url
 process.env.VITE_SUPABASE_PUBLISHABLE_KEY=anon
 server=await createServer({server:{host:'127.0.0.1',port:5187,strictPort:true}})
 await server.listen()
 browser=await chromium.launch({headless:true})
 const page=await browser.newPage()
 await page.goto(`http://127.0.0.1:5187/#invite=${invitation}`)
 await page.getByRole('heading',{name:'Iniciar sesión'}).waitFor()
 assert.equal(new URL(page.url()).hash,'','invitation remains in address bar')
 await page.getByLabel('Correo electrónico').fill(users[1].email)
 await page.getByLabel('Contraseña').fill(password)
 await page.getByRole('button',{name:'Entrar',exact:true}).click()
 const replacement=randomBytes(24).toString('base64url')
 if(isolated){
  await page.getByRole('button',{name:'Cambiar contraseña temporal'}).click()
  await page.getByLabel('Nueva contraseña').fill(replacement)
  await page.getByLabel('Repetir contraseña').fill(replacement)
  await page.getByRole('button',{name:'Guardar contraseña'}).click()
  await page.getByText('Contraseña actualizada.',{exact:false}).waitFor()
 }else await page.getByRole('button',{name:'Ya uso una contraseña personal'}).click()
 await page.getByRole('button',{name:'Vincular mi cuenta'}).click()
 await page.getByRole('button',{name:'Dígito 1'}).waitFor()
 for(const digit of '0000')await page.getByRole('button',{name:`Dígito ${digit}`}).click()
 await page.getByText('Ese código no coincide.',{exact:false}).waitFor()
 for(const digit of '2468')await page.getByRole('button',{name:`Dígito ${digit}`}).click()
 await page.getByRole('button',{name:'Saltar introducción'}).waitFor()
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
 const missing=objectPath+'-absent'
 const batch=check(await clients.recipient.storage.from('xodo-private').createSignedUrls([missing,objectPath],60),'sign photo batch')
 const published=batch.find(row=>row.path===objectPath&&!row.error)
 assert.ok(published?.signedUrl,'missing authorized photo in batch')
 assert.equal(batch.filter(row=>row.signedUrl).length,1,'expected exactly one authorized photo')
 const download=await fetch(published.signedUrl)
 assert.equal(download.status,200,'batch photo download failed')
 assert.deepEqual(Buffer.from(await download.arrayBuffer()),image)
 if(isolated){
  await page.getByRole('button',{name:'Saltar introducción'}).click()
  await page.getByRole('navigation',{name:'Mi espacio'}).waitFor()
  await page.getByRole('button',{name:'Salir',exact:true}).click()
  await page.getByRole('button',{name:'Abrir mi sorpresa'}).waitFor()
  await page.reload()
  await page.getByRole('button',{name:'Abrir mi sorpresa'}).click()
  await page.getByRole('button',{name:'Acceso de pruebas'}).click()
  await page.getByRole('heading',{name:'Iniciar sesión'}).waitFor()
  await page.getByLabel('Correo electrónico').fill(users[1].email)
  await page.getByLabel('Contraseña').fill(replacement)
  await page.getByRole('button',{name:'Entrar',exact:true}).click()
  await page.getByRole('button',{name:'Dígito 1'}).waitFor()
  assert.equal(await page.getByRole('navigation',{name:'Mi espacio'}).count(),0)
  for(const digit of '2468')await page.getByRole('button',{name:'Dígito '+digit}).click()
  await page.getByRole('navigation',{name:'Mi espacio'}).waitFor()
  assert.equal(await page.getByRole('button',{name:'Saltar introducción'}).count(),0)
  console.log('Temporary password replacement, logout, PIN relock and persisted intro preference passed.')
 }
 console.log('Auth, browser invitation and PIN, catalog access, private image upload and recipient download passed.')
}finally{
 try{await browser?.close()}catch{console.error('Test browser cleanup failed');process.exitCode=1}
 try{await server?.close()}catch{console.error('Test server cleanup failed');process.exitCode=1}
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
   runSql(`delete from public.recipient_invitations where issued_by in (${ids}); delete from public.audit_logs where actor_id in (${ids}); ${pinCreated?'delete from public.recipient_pin where singleton;':''}`)
  }catch{console.error('Test invitation/audit cleanup failed');process.exitCode=1}
 }
 for(const user of users){
  const removed=await privileged.auth.admin.deleteUser(user.id)
  if(removed.error){console.error('Test user cleanup failed:',removed.error.message);process.exitCode=1}
 }
}

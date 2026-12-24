import {test,expect} from '@playwright/test'
test('respeta el silencio guardado cuando la pista carga después de las preferencias',async({page})=>{
 const user={id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'admin@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const enc=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const token=`${enc({alg:'none'})}.${enc({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 let saved:unknown
 await page.route('https://xodo-test.invalid/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname
  const json=(value:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(value)})
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake',user})
  if(path==='/auth/v1/user')return json(user)
  if(path==='/rest/v1/user_roles')return json([{role:'admin'}])
  if(path==='/rest/v1/rpc/get_audio_settings')return json([{volume:.3,muted:true}])
  if(path==='/rest/v1/rpc/set_audio_settings'){saved=req.postDataJSON();return json(null)}
  if(path==='/rest/v1/music_tracks')return json(new URL(req.url()).searchParams.has('active')?{id:'00000000-0000-4000-8000-000000000011',object_path:'test/track',title:'Piano de prueba'}:[])
  if(path.startsWith('/storage/v1/object/sign/xodo-audio/')){await new Promise(resolve=>setTimeout(resolve,150));return json({signedURL:'/object/sign/xodo-audio/test?token=test'})}
  if(path==='/rest/v1/rpc/get_reminder_preference')return json(true)
  if(['/rest/v1/coupons','/rest/v1/coupon_requests','/rest/v1/notifications','/rest/v1/media_assets','/rest/v1/coupon_completions','/rest/v1/push_delivery_jobs'].includes(path))return json([])
  return json({message:'unused'},404)
 })
 await page.goto('./');await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();await page.getByRole('button',{name:'Entrar a Xodó'}).click()
 await page.getByLabel('Correo electrónico').fill(user.email);await page.getByLabel('Contraseña').fill('test');await page.getByRole('button',{name:'Entrar',exact:true}).click()
 const player=page.getByRole('complementary',{name:'Reproductor de música'})
 await expect(player).toBeVisible()
 await expect(player.locator('audio')).toHaveJSProperty('muted',true)
 await player.getByRole('button',{name:'Controles de música'}).click()
 await player.getByRole('button',{name:'Activar sonido'}).click()
 await expect(player.locator('audio')).toHaveJSProperty('muted',false)
 await expect.poll(()=>saved).toEqual({p_volume:.3,p_muted:false})
})
test('carga de música pendiente se puede reintentar y activar',async({page})=>{
 const user={id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'admin@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const enc=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const token=`${enc({alg:'none'})}.${enc({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 const track={id:'00000000-0000-4000-8000-000000000011',object_path:`${user.id}/track`,title:'Piano de prueba',state:'pending',active:false,mime_type:'audio/mpeg'}
 let reserved=false,attempts=0
 await page.route('https://xodo-test.invalid/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname
  const json=(value:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(value)})
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake',user})
  if(path==='/auth/v1/user')return json(user)
  if(path==='/rest/v1/user_roles')return json([{role:'admin'}])
  if(path==='/rest/v1/rpc/get_audio_settings')return json([{volume:.5,muted:false}])
  if(path==='/rest/v1/music_tracks')return json(new URL(req.url()).searchParams.has('active')?(track.active?track:null):(reserved?[track]:[]))
  if(path==='/rest/v1/rpc/reserve_music'){reserved=true;return json(track)}
  if(path.startsWith('/storage/v1/object/xodo-audio/'))return json({Key:track.object_path})
  if(path==='/rest/v1/rpc/activate_music'){attempts++;if(attempts===1)return json({message:'temporary'},503);track.state='ready';track.active=true;return json(null)}
  if(path.startsWith('/storage/v1/object/sign/xodo-audio/'))return json({signedURL:'/object/sign/xodo-audio/test?token=test'})
  if(path==='/rest/v1/rpc/get_reminder_preference')return json(true)
  if(['/rest/v1/coupons','/rest/v1/coupon_requests','/rest/v1/notifications','/rest/v1/media_assets','/rest/v1/coupon_completions','/rest/v1/push_delivery_jobs'].includes(path))return json([])
  return json({message:'unused'},404)
 })
 await page.goto('./');await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();await page.getByRole('button',{name:'Entrar a Xodó'}).click()
 await page.getByLabel('Correo electrónico').fill(user.email);await page.getByLabel('Contraseña').fill('test');await page.getByRole('button',{name:'Entrar',exact:true}).click()
 await page.getByLabel('Nombre de la pista').fill(track.title)
 await page.getByLabel('Archivo de audio').setInputFiles({name:'test.mp3',mimeType:'audio/mpeg',buffer:Buffer.from('archivo de prueba')})
 await page.getByLabel('Tengo permiso para usar esta pista').check()
 await page.getByRole('button',{name:'Subir y activar'}).click()
 await expect(page.getByText(/no pudo leer la pista de audio/)).toBeVisible({timeout:12000})
 expect(reserved).toBe(false)
 // Simulate readable metadata only for the subsequent mocked upload and retry.
 await page.evaluate(()=>{
  const load=HTMLVideoElement.prototype.load
  HTMLVideoElement.prototype.load=function(){
   if(!this.src.startsWith('blob:'))return load.call(this)
   Object.defineProperty(this,'duration',{value:30})
   this.dispatchEvent(new Event('loadedmetadata'))
  }
 })
 await page.getByRole('button',{name:'Subir y activar'}).click()
 await expect(page.getByText('No se completó la carga.',{exact:false})).toBeVisible()
 await page.getByRole('button',{name:'Reintentar activación'}).click()
 await expect(page.getByText('Pista activada.')).toBeVisible()
 await expect(page.getByRole('button',{name:'Reproducir música'})).toBeVisible()
 expect(attempts).toBe(2)
})

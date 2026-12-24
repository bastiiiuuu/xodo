import {test,expect} from '@playwright/test'
for(const mode of ['desktop','ios-browser','ios-installed','foreign-scope','foreign-script']){
test('permiso explícito y registro en '+mode,async({page})=>{
 if(mode.startsWith('ios-')){
  await page.setViewportSize({width:390,height:844})
  await page.addInitScript(installed=>{
   Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS like Mac OS X)'})
   Object.defineProperty(navigator,'standalone',{value:installed})
  },mode==='ios-installed')
 }
 await page.addInitScript(scenario=>{
  let active=false
  const state={permission:'granted',subscriptionError:'',failRemoval:false,unsubscribed:0}
  Object.defineProperty(window,'__pushFixture',{value:state})
  Object.defineProperty(window,'__permissionCalls',{value:{count:0},configurable:true})
  const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/test',toJSON:()=>({endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:'a'.repeat(87),auth:'b'.repeat(22)}}),unsubscribe:async()=>{state.unsubscribed++;if(state.failRemoval)throw Error('browser unavailable');active=false;return true}}
  Object.defineProperty(window,'Notification',{value:{requestPermission:async()=>{(window as any).__permissionCalls.count++;return state.permission}},configurable:true})
  Object.defineProperty(window,'PushManager',{value:function(){},configurable:true})
  Object.defineProperty(navigator,'serviceWorker',{value:{getRegistration:async()=>({scope:location.origin+(scenario==='foreign-scope'?'/another/':'/'),active:{scriptURL:location.origin+(scenario==='foreign-script'?'/other.js':'/sw.js')},pushManager:{getSubscription:async()=>active?subscription:null,subscribe:async()=>{if(state.subscriptionError)throw new DOMException("test",state.subscriptionError);active=true;return subscription}}})},configurable:true})
 },mode)
 const user={id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'admin@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const enc=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url'),token=`${enc({alg:'none'})}.${enc({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 let registrations=0,removals=0,rejectRegistration=false
 await page.route('https://xodo-test.invalid/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,json=(v:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(v)})
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake',user})
  if(path==='/auth/v1/user')return json(user)
  if(path==='/rest/v1/user_roles')return json([{role:'admin'}])
  if(path==='/rest/v1/rpc/get_reminder_preference')return json(true)
  if(path==='/rest/v1/rpc/register_push_subscription'){registrations++;return rejectRegistration?json({message:"registration unavailable"},403):json(null)}
  if(path==='/rest/v1/rpc/remove_push_subscription'){removals++;return json(null)}
  if(['/rest/v1/coupons','/rest/v1/coupon_requests','/rest/v1/notifications','/rest/v1/media_assets','/rest/v1/coupon_completions'].includes(path))return json([])
  return json({message:'unused'},404)
 })
 await page.goto('/');await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();await page.getByRole('button',{name:'Acceso de pruebas'}).click()
 await page.getByLabel('Correo electrónico').fill(user.email);await page.getByLabel('Contraseña').fill('test');await page.getByRole('button',{name:'Entrar',exact:true}).click()
 if(mode.startsWith('foreign-')){
  await expect(page.getByText(/El servicio de avisos de Xodó aún no está listo/)).toBeVisible()
  await expect(page.getByRole('button',{name:'Registrar este dispositivo'})).toHaveCount(0)
  expect(await page.evaluate(()=>(window as any).__permissionCalls.count)).toBe(0)
  expect(registrations).toBe(0)
  return
 }
 if(mode==='ios-browser'){
  await expect(page.getByRole('region',{name:'Instalar Xodó para recibir avisos'})).toContainText('Safari')
  await expect(page.getByRole('button',{name:'Registrar este dispositivo'})).toHaveCount(0)
  expect(await page.evaluate(()=>(window as any).__permissionCalls.count)).toBe(0)
  expect(registrations).toBe(0)
  return
 }
 await expect(page.getByRole('button',{name:'Registrar este dispositivo'})).toBeVisible()
 expect(await page.evaluate(()=>(window as any).__permissionCalls.count)).toBe(0)
 await page.getByRole('button',{name:'Registrar este dispositivo'}).click()
 await expect(page.getByText('Dispositivo registrado para pruebas. La entrega aún no está activada.')).toBeVisible()
 expect(registrations).toBe(1);expect(await page.evaluate(()=>(window as any).__permissionCalls.count)).toBe(1)
 await page.getByRole('button',{name:'Retirar este dispositivo'}).click();await expect(page.getByText('Dispositivo retirado.')).toBeVisible();expect(removals).toBe(1)
 const register=page.getByRole('button',{name:'Registrar este dispositivo'})
 await page.evaluate(()=>{(window as any).__pushFixture.permission='denied'})
 await register.click()
 await expect(page.getByText('No se concedió permiso en este dispositivo.')).toBeVisible()
 expect(registrations).toBe(1)
 await page.evaluate(()=>{(window as any).__pushFixture.permission='granted'})
 for(const [name,message] of [['AbortError','El navegador no pudo crear la suscripción'],['NotAllowedError','El navegador bloqueó la suscripción']]){
  await page.evaluate(value=>{(window as any).__pushFixture.subscriptionError=value},name)
  await register.click()
  await expect(page.getByText(message,{exact:false})).toBeVisible()
  expect(registrations).toBe(1)
 }
 await page.evaluate(()=>{(window as any).__pushFixture.subscriptionError=''})
 rejectRegistration=true
 await register.click()
 await expect(page.getByText(/No se pudo registrar este dispositivo/)).toBeVisible()
 expect(await page.evaluate(()=>(window as any).__pushFixture.unsubscribed)).toBe(2)
 rejectRegistration=false
 await register.click()
 await page.evaluate(()=>{(window as any).__pushFixture.failRemoval=true})
 await page.getByRole('button',{name:'Retirar este dispositivo'}).click()
 await expect(page.getByText('Retirado del servidor. Revisa los permisos del navegador.')).toBeVisible()
 await expect(register).toBeEnabled()
 expect(removals).toBe(2)
})

}

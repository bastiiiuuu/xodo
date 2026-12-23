import {test,expect} from '@playwright/test'
test('solicita permiso solo por interacción y permite retirar el dispositivo',async({page})=>{
 await page.addInitScript(()=>{
  let active=false
  Object.defineProperty(window,'__permissionCalls',{value:{count:0},configurable:true})
  const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/test',toJSON:()=>({endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:'a'.repeat(87),auth:'b'.repeat(22)}}),unsubscribe:async()=>{active=false;return true}}
  Object.defineProperty(window,'Notification',{value:{requestPermission:async()=>{(window as any).__permissionCalls.count++;return 'granted'}},configurable:true})
  Object.defineProperty(window,'PushManager',{value:function(){},configurable:true})
  Object.defineProperty(navigator,'serviceWorker',{value:{getRegistration:async()=>({pushManager:{getSubscription:async()=>active?subscription:null,subscribe:async()=>{active=true;return subscription}}})},configurable:true})
 })
 const user={id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'admin@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const enc=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url'),token=`${enc({alg:'none'})}.${enc({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 let registrations=0,removals=0
 await page.route('https://xodo-test.invalid/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,json=(v:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(v)})
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake',user})
  if(path==='/auth/v1/user')return json(user)
  if(path==='/rest/v1/user_roles')return json([{role:'admin'}])
  if(path==='/rest/v1/rpc/get_reminder_preference')return json(true)
  if(path==='/rest/v1/rpc/register_push_subscription'){registrations++;return json(null)}
  if(path==='/rest/v1/rpc/remove_push_subscription'){removals++;return json(null)}
  if(['/rest/v1/coupons','/rest/v1/coupon_requests','/rest/v1/notifications','/rest/v1/media_assets','/rest/v1/coupon_completions'].includes(path))return json([])
  return json({message:'unused'},404)
 })
 await page.goto('/');await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();await page.getByRole('button',{name:'Acceso de pruebas'}).click()
 await page.getByLabel('Correo electrónico').fill(user.email);await page.getByLabel('Contraseña').fill('test');await page.getByRole('button',{name:'Entrar',exact:true}).click()
 await expect(page.getByRole('button',{name:'Registrar este dispositivo'})).toBeVisible()
 expect(await page.evaluate(()=>(window as any).__permissionCalls.count)).toBe(0)
 await page.getByRole('button',{name:'Registrar este dispositivo'}).click()
 await expect(page.getByText('Dispositivo registrado para pruebas. La entrega aún no está activada.')).toBeVisible()
 expect(registrations).toBe(1);expect(await page.evaluate(()=>(window as any).__permissionCalls.count)).toBe(1)
 await page.getByRole('button',{name:'Retirar este dispositivo'}).click();await expect(page.getByText('Dispositivo retirado.')).toBeVisible();expect(removals).toBe(1)
})

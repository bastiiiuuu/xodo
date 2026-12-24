import {test,expect} from '@playwright/test'
test('tras una respuesta perdida y recarga consulta el estado confirmado por servidor',async({page})=>{
 // Two full sign-ins and a failed network request can exceed 30s on WebKit.
 test.setTimeout(60000)
 const user={id:'00000000-0000-4000-8000-000000000002',aud:'authenticated',role:'authenticated',email:'damari@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const enc=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url'),token=`${enc({alg:'none'})}.${enc({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 let committed=false,calls=0
 await page.route('https://xodo-test.invalid/**',async route=>{
  const path=new URL(route.request().url()).pathname,json=(x:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(x)})
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake',user})
  if(path==='/auth/v1/user')return json(user)
  if(path==='/rest/v1/user_roles')return json([{role:'recipient'}])
  if(path==='/rest/v1/rpc/verify_recipient_pin')return json('ok')
  if(path==='/rest/v1/rpc/get_intro_seen')return json(true)
  if(path==='/rest/v1/rpc/get_experience_progress')return json(0)
  if(path==='/rest/v1/rpc/get_coupon_states')return json([{coupon_id:1,state:committed?'requested':'available',already_completed:false}])
  if(path==='/rest/v1/rpc/request_coupon'){calls++;committed=true;return route.abort('failed')}
  if(path==='/rest/v1/rpc/get_reminder_preference')return json(true)
  if(path==='/rest/v1/rpc/secret_progress')return json([{discovered:false,completed:0,unlocked:false}])
  if(path==='/rest/v1/coupons')return json([{id:1,name:'Una cita',experience:'Cine',category:'Salidas',notice_hours:48,revision:1,unlimited:false}])
  if(path==='/rest/v1/coupon_requests')return json(committed?[{id:'request-1',coupon_id:1,status:'requested',scheduled_for:'2099-05-10T15:00:00Z',proposed_for:null,proposed_by:null}]:[])
  if(['/rest/v1/notifications','/rest/v1/media_assets','/rest/v1/coupon_completions'].includes(path))return json([])
  return json({message:'unused'},404)
 })
 await page.goto('./');await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();await page.getByRole('button',{name:'Acceso de pruebas'}).click()
 await page.getByLabel('Correo electrónico').fill(user.email);await page.getByLabel('Contraseña').fill('test');await page.getByRole('button',{name:'Entrar',exact:true}).click()
 for(const digit of ['2','4','6','8'])await page.getByRole('button',{name:`Dígito ${digit}`}).click()
 await page.getByRole('combobox',{name:'Experiencia',exact:true}).selectOption('1')
 await page.getByLabel('Fecha y hora en Santiago').fill('2099-05-10T12:00')
 await page.getByRole('button',{name:'Enviar solicitud'}).click();await expect(page.getByText('No pudimos confirmar la operación.',{exact:false})).toBeVisible()
 await page.reload();await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();await page.getByRole('button',{name:'Acceso de pruebas'}).click()
 for(const digit of ['2','4','6','8'])await page.getByRole('button',{name:`Dígito ${digit}`}).click()
 await expect(page.getByRole('button',{name:/Nº 001.*Solicitado/})).toBeVisible()
 await expect(page.getByRole('button',{name:'Enviar solicitud'})).toBeDisabled();expect(calls).toBe(1)
})

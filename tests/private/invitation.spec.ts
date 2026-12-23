import {test,expect} from '@playwright/test'
test('una invitada puede registrar una cuenta y recibe instrucciones para confirmarla',async({page})=>{
 let registration:unknown
 await page.route('https://xodo-test.invalid/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/auth/v1/signup'){
   registration=route.request().postDataJSON()
   return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:'00000000-0000-4000-8000-000000000002',email:'test@example.invalid',identities:[]})})
  }
  return route.fulfill({status:404,contentType:'application/json',body:'{}'})
 })
 await page.goto(`/#invite=${'a'.repeat(64)}`)
 await page.getByRole('button',{name:'Crear una cuenta'}).click()
 await page.getByLabel('Correo electrónico').fill('test@example.invalid')
 await page.getByLabel('Contraseña').fill('password-de-prueba')
 await page.getByRole('button',{name:'Crear cuenta',exact:true}).click()
 await expect(page.getByRole('status')).toContainText('vuelve a abrir el enlace privado')
 expect(registration).toMatchObject({email:'test@example.invalid',password:'password-de-prueba'})
 await expect(page.getByLabel('Contraseña')).toHaveValue('')
})
test('invitación se canjea tras autenticar y desaparece de la barra',async({page})=>{
 const invitation='a'.repeat(64),user={id:'00000000-0000-4000-8000-000000000002',aud:'authenticated',role:'authenticated',email:'test@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const enc=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const token=`${enc({alg:'none'})}.${enc({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 let linked=false,received:unknown
 await page.route('https://xodo-test.invalid/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname
  const json=(v:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(v)})
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake',user})
  if(path==='/auth/v1/user')return json(user)
  if(path==='/rest/v1/user_roles')return json(linked?[{role:'recipient'}]:[])
  if(path==='/rest/v1/rpc/redeem_recipient_invitation'){received=req.postDataJSON();linked=true;return json('ok')}
  return json({message:'unused'},404)
 })
 await page.goto(`/#invite=${invitation}`)
 await expect(page.getByRole('heading',{name:'Iniciar sesión'})).toBeVisible()
 expect(new URL(page.url()).hash).toBe('')
 await page.getByLabel('Correo electrónico').fill(user.email);await page.getByLabel('Contraseña').fill('test');await page.getByRole('button',{name:'Entrar',exact:true}).click()
 await page.getByRole('button',{name:'Vincular mi cuenta'}).click()
 await expect(page.getByRole('button',{name:'Dígito 1'})).toBeVisible()
 expect(received).toEqual({p_token:invitation})
})

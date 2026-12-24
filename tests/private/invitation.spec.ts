import {test,expect} from '@playwright/test'
for(const temporary of [true,false])test('invitación sin fragmento visible y contraseña '+(temporary?'temporal':'personal'),async({page})=>{
 const invitation='a'.repeat(64),user={id:'00000000-0000-4000-8000-000000000002',aud:'authenticated',role:'authenticated',email:'test@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const enc=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const token=`${enc({alg:'none'})}.${enc({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 let logouts=0
 let updates=0
 let linked=false,received:unknown
 await page.route('https://xodo-test.invalid/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname
  const json=(v:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(v)})
  if(path==='/auth/v1/logout')return ++logouts===1?json({message:'unavailable'},500):route.fulfill({status:204})
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake',user})
  if(path==='/auth/v1/user'&&req.method()==='PUT'){
   updates++
   if(updates===1)return json({message:'unavailable'},400)
   return json(user)
  }
  if(path==='/auth/v1/user')return json(user)
  if(path==='/rest/v1/user_roles')return json(linked?[{role:'recipient'}]:[])
  if(path==='/rest/v1/rpc/redeem_recipient_invitation'){received=req.postDataJSON();linked=true;return json('ok')}
  return json({message:'unused'},404)
 })
 await page.goto(`./#invite=${invitation}`)
 await expect(page.getByRole('heading',{name:'Iniciar sesión'})).toBeVisible()
 expect(new URL(page.url()).hash).toBe('')
 await page.getByLabel('Correo electrónico').fill(user.email);await page.getByLabel('Contraseña').fill('test');await page.getByRole('button',{name:'Entrar',exact:true}).click()
 if(temporary){
  await page.getByRole('button',{name:'Cambiar contraseña temporal'}).click()
  const save=page.getByRole('button',{name:'Guardar contraseña'})
  const fill=async(repeat:string)=>{
   await page.getByLabel('Nueva contraseña').fill('sample-only-42')
   await page.getByLabel('Repetir contraseña').fill(repeat)
   await save.click()
  }
  await fill('mismatch')
  await expect(page.getByText(/deben coincidir/)).toBeVisible()
  expect(updates).toBe(0)
  await fill('sample-only-42')
  await expect(page.getByText(/No se pudo cambiar/)).toBeVisible()
  await expect(page.getByLabel('Nueva contraseña')).toHaveValue('')
  await expect(page.getByLabel('Repetir contraseña')).toHaveValue('')
  expect(received).toBeUndefined()
  await fill('sample-only-42')
  await expect(page.getByText(/Contraseña actualizada/)).toBeVisible()
 }else await page.getByRole('button',{name:'Ya uso una contraseña personal'}).click()
 expect(updates).toBe(temporary?2:0)
 expect(received).toBeUndefined()
 await page.getByRole('button',{name:'Vincular mi cuenta'}).click()
 await expect(page.getByRole('button',{name:'Dígito 1'})).toBeVisible()
 expect(received).toEqual({p_token:invitation})
 if(temporary){
  await page.getByRole('button',{name:'Cerrar sesión'}).click()
  await expect(page.getByRole('alert')).toContainText('La sesión puede seguir activa')
  await expect(page.locator('.pin-inner')).toHaveCount(0)
  await page.reload()
  await page.getByRole('button',{name:'Abrir mi sorpresa'}).click()
  await page.getByRole('button',{name:'Acceso de pruebas'}).click()
  await page.getByRole('button',{name:'Reintentar cierre'}).click()
  await page.getByRole('button',{name:'Abrir mi sorpresa'}).click()
  await page.getByRole('button',{name:'Acceso de pruebas'}).click()
  await expect(page.getByRole('heading',{name:'Iniciar sesión'})).toBeVisible()
  expect(logouts).toBe(2)
 }
})

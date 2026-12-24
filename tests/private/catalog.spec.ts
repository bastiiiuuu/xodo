import {test,expect} from '@playwright/test'

test('administrador edita el catálogo con una revisión comprobada',async({page})=>{
 const user={id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'admin@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const encoded=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const token=`${encoded({alg:'none',typ:'JWT'})}.${encoded({sub:user.id,role:'authenticated',aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 let coupon={id:1,name:'Nombre original',experience:'Una salida',category:'Salidas',notice_hours:48,revision:1,unlimited:false}
 let received:Record<string,unknown>|null=null
 let reads=0,writes=0,seen=0
 let reward='Texto sintético'
 let failed=true,retried=false
 await page.route('https://xodo-test.invalid/**',async route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname
  if(path.endsWith('/mark_intro_seen'))seen++
  const json=(body:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)})
  if(path==='/rest/v1/rpc/issue_recipient_invitation')return json('b'.repeat(64))
  if(path==='/rest/v1/rpc/read_secret_reward'){reads++;return json(reward)}
  if(path==='/rest/v1/rpc/set_secret_reward'){
   if(++writes===1)return json({message:'unavailable'},503)
   reward=request.postDataJSON().p_content
   return route.fulfill({status:204})
  }
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake-refresh-token',user})
  if(path==='/auth/v1/user')return json(user)
  if(path==='/rest/v1/user_roles')return json([{role:'admin'}])
  if(path==='/rest/v1/coupons')return json([coupon])
  if(path==='/rest/v1/push_delivery_jobs')return json(failed?[{id:'00000000-0000-4000-8000-000000000111',status:'failed',attempts:5,last_error_code:'TRANSIENT',subscription_id:'sub',updated_at:'2027-01-01T00:00:00Z'}]:[])
  if(path==='/rest/v1/rpc/retry_failed_push_job'){retried=true;failed=false;return json(null)}
  if(path==='/rest/v1/rpc/edit_coupon'){
   received=request.postDataJSON() as Record<string,unknown>
   coupon={...coupon,name:String(received.p_name),revision:2};return json(coupon)
  }
  if(['/rest/v1/coupon_requests','/rest/v1/notifications','/rest/v1/media_assets','/rest/v1/coupon_completions'].includes(path))return json([])
  return json({message:'unexpected request'},404)
 })
 await page.goto('./');await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();await page.getByRole('button',{name:'Entrar a Xodó'}).click()
 await page.getByLabel('Correo electrónico').fill(user.email);await page.getByLabel('Contraseña').fill('test-password');await page.getByRole('button',{name:'Entrar',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Editar experiencias'})).toBeVisible()
 await page.getByRole('button',{name:'Ver la introducción'}).click()
 await page.getByRole('button',{name:'Saltar introducción'}).click()
 await page.getByRole('button',{name:'Ver inicio y cupones'}).click()
 await expect(page.locator('#inicio')).toBeVisible()
 await expect(page.locator('#coleccion .foil')).toHaveCount(1)
 await expect(page.locator('#coleccion').getByText('Elegir fecha')).toHaveCount(0)
 await page.getByRole('button',{name:'Ocultar vista previa'}).click()
 expect(seen).toBe(0)
 await page.getByRole('combobox',{name:'Experiencia',exact:true}).selectOption('1')
 await page.getByLabel('Nombre',{exact:true}).fill('Nueva experiencia')
 await page.getByRole('button',{name:'Guardar experiencia'}).click()
 await expect(page.getByText('Cambios guardados.')).toBeVisible()
 expect(received).toMatchObject({p_id:1,p_expected_revision:1,p_name:'Nueva experiencia'})
 await expect(page.getByLabel('Nombre',{exact:true})).toHaveValue('Nueva experiencia')
 await page.getByRole('button',{name:'Reintentar envío'}).click()
 await expect(page.getByText('Envío reprogramado. Requiere un emisor activo.')).toBeVisible();expect(retried).toBe(true)
 expect(reads).toBe(0)
 const open=page.getByRole('button',{name:'Abrir editor privado'})
 const field=page.getByLabel('Contenido final privado')
 await open.click()
 await expect(field).toHaveValue(reward)
 await field.fill('Revisión privada')
 const save=page.getByRole('button',{name:'Guardar contenido'})
 await save.click()
 await expect(page.getByText(/El texto sigue disponible/)).toBeVisible()
 await expect(field).toHaveValue('Revisión privada')
 await save.click()
 await expect(field).toHaveCount(0)
 await open.click()
 await expect(field).toHaveValue('Revisión privada')
 await field.fill('Cambio descartado')
 await page.getByRole('button',{name:'Cerrar sin guardar'}).click()
 await expect(field).toHaveCount(0)
 expect(reward).toBe('Revisión privada')
 expect(writes).toBe(2)
 await page.clock.install()
 await page.getByRole('button',{name:'Crear enlace privado'}).click()
 const invite=page.getByLabel('Enlace de un solo uso')
 await expect(invite).toHaveValue(new URL('./#invite='+'b'.repeat(64),page.url()).href)
 await expect(page.getByText(/Vencimiento estimado en Santiago/)).toBeVisible()
 await page.clock.fastForward(86401000)
 await expect(invite).toHaveCount(0)
 await expect(page.getByRole('button',{name:'Copiar enlace'})).toHaveCount(0)
 await expect(page.getByText(/Terminó el plazo/)).toBeVisible()
})

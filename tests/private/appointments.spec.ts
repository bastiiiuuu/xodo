import {test,expect} from '@playwright/test'
test('gestiona citas y evita aceptar fechas vencidas o completar visitas futuras',async({page})=>{
 const user={id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'admin@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const encoded=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const token=`${encoded({alg:'none',typ:'JWT'})}.${encoded({sub:user.id,role:'authenticated',aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 const future=new Date(Date.now()+86400000).toISOString()
 const past=new Date(Date.now()-86400000).toISOString()
 const rows=[
  {id:'one',coupon_id:1,status:'requested',scheduled_for:future,proposed_for:null as string|null,proposed_by:null as string|null},
  {id:'two',coupon_id:2,status:'confirmed',scheduled_for:past,proposed_for:null,proposed_by:null},
  {id:'three',coupon_id:3,status:'rescheduled',scheduled_for:future,proposed_for:past,proposed_by:'other'},
  {id:'four',coupon_id:4,status:'rescheduled',scheduled_for:future,proposed_for:future,proposed_by:'other'}
 ]
 const actions:string[]=[]
 await page.route('https://xodo-test.invalid/**',async route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname
  const json=(body:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)})
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake-refresh-token',user})
  if(path==='/auth/v1/user')return json(user)
  if(path==='/rest/v1/user_roles')return json([{role:'admin'}])
  if(path==='/rest/v1/coupons')return json(rows.map(row=>({id:row.coupon_id,name:'Salida '+row.coupon_id,category:'Salidas',experience:'Una cita',notice_hours:48,revision:1,unlimited:false})))
  if(path==='/rest/v1/coupon_requests')return json(rows)
  if(path==='/rest/v1/rpc/update_coupon_request'){
   const {p_request_id:id,p_action:action,p_scheduled_for:date}=request.postDataJSON()
   actions.push(id+' '+action)
   const record=rows.find(row=>row.id===id)!
   if(action==='propose'){
    Object.assign(record,{proposed_for:date,proposed_by:user.id,status:'rescheduled'})
   }else{
    const states:Record<string,string>={complete:'completed',accept:'confirmed',decline:'requested',cancel:'cancelled',confirm:'confirmed'}
    Object.assign(record,{proposed_for:null,proposed_by:null,status:states[action]})
   }
   return json(record)
  }
  return json([])
 })
 await page.goto('./')
 await page.getByRole('button',{name:'Abrir mi sorpresa'}).click()
 await page.getByRole('button',{name:'Acceso de pruebas'}).click()
 await page.getByLabel('Correo electrónico').fill(user.email)
 await page.getByLabel('Contraseña').fill('test-password')
 await page.getByRole('button',{name:'Entrar',exact:true}).click()
 const row=(id:number)=>page.locator('#citas').getByRole('article',{name:'Salida '+id})
 const button=(id:number,name:string)=>row(id).getByRole('button',{name,exact:true})
 await button(1,'Confirmar').click()
 await expect(row(1)).toContainText('Confirmado')
 await expect(button(1,'Marcar completada')).toHaveCount(0)
 await row(1).getByLabel('Proponer otra fecha en Santiago').fill('2020-01-01T13:00')
 await button(1,'Proponer fecha').click()
 await expect(row(1)).toContainText('Elige una fecha futura')
 await row(1).getByLabel('Proponer otra fecha en Santiago').fill('2099-01-11T13:00')
 await button(1,'Proponer fecha').click()
 await expect(row(1)).toContainText('Propuesta enviada')
 await expect(button(1,'Aceptar propuesta')).toHaveCount(0)
 await button(1,'Cancelar solicitud').click()
 await expect(row(1)).toContainText('Cancelado')
 await button(2,'Marcar completada').click()
 await expect(row(2)).toContainText('Completado')
 await expect(row(3)).toContainText('La propuesta venció')
 await expect(button(3,'Aceptar propuesta')).toHaveCount(0)
 await button(3,'Rechazar propuesta').click()
 await expect(row(3)).toContainText('Solicitado')
 await button(4,'Aceptar propuesta').click()
 await expect(row(4)).toContainText('Confirmado')
 expect(actions).toEqual(['one confirm','one propose','one cancel','two complete','three decline','four accept'])
})

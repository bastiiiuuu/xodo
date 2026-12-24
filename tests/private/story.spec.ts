import {test,expect} from '@playwright/test'
import {santiagoDate} from '../../src/private/calendar'
test.use({actionTimeout:5000})
test('primera visita muestra fotos autorizadas y permite repetir la historia',async({page})=>{
 const audit=test.info().project.metadata.audit===true
 if(!audit)await page.setViewportSize({width:390,height:844})
 const errors:string[]=[]
 page.on('pageerror',error=>errors.push(error.message))
 async function capture(name:string){
  if(!audit)return
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),name).toBeLessThanOrEqual(0)
  await page.screenshot({path:test.info().outputPath(name+'.jpg'),quality:90,scale:'css'})
 }
 await page.addInitScript(()=>{
  Object.defineProperty(HTMLMediaElement.prototype,'paused',{get(){return !(this as HTMLMediaElement & {testPlaying?:boolean}).testPlaying},configurable:true})
  Object.defineProperty(window,'__musicPlays',{value:{count:0}})
  HTMLMediaElement.prototype.play=async function(){(window as unknown as {__musicPlays:{count:number}}).__musicPlays.count++;(this as HTMLMediaElement & {testPlaying?:boolean}).testPlaying=true;this.dispatchEvent(new Event('play'))}
  HTMLMediaElement.prototype.pause=function(){(this as HTMLMediaElement & {testPlaying?:boolean}).testPlaying=false;this.dispatchEvent(new Event('pause'))}
 })
 const user={id:'00000000-0000-4000-8000-000000000002',aud:'authenticated',role:'authenticated',email:'damari@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-12-01T00:00:00Z'}
 const enc=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const token=`${enc({alg:'none'})}.${enc({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.signature`
 let denyLibrary=false
 let ready=()=>{}
 const hold=new Promise<void>(resolve=>{ready=resolve})
 let releaseReward!:()=>void
 const rewardWait=new Promise<void>(resolve=>{releaseReward=resolve})
 let albumOpened=false
 let seen=false,markCalls=0,signCalls=0,pinCalls=0,discovered=false,unlocked=false,secretReads=0,reminders=true,reminderFails=false,newNotice=false
 let progressCalls=0,discoverCalls=0,releaseOldProgress:()=>void=()=>{},oldProgressReleased=false
 let updatedPassword:unknown
 let avatarSettings={avatar_style:'shark',avatar_background:'lilac',avatar_festive:false}
 const oldProgress=new Promise<void>(resolve=>{releaseOldProgress=resolve})
 const submissions:Record<string,unknown>[]=[]
 let committed=false
 const confirmedAt=new Date(Date.now()+86400000).toISOString(),proposalAt=new Date(Date.now()+172800000).toISOString()
 const photo={id:'photo-1',object_path:'user/photo-1',content_hash:'abc',caption:'Nuestro recuerdo',position:0}
 await page.route('https://xodo-test.invalid/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname
  const json=(v:unknown,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(v)})
  if(path==='/auth/v1/logout')return route.fulfill({status:204})
  if(path==='/auth/v1/token')return json({access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake',user})
  if(path==='/auth/v1/user'){if(req.method()==='PUT')updatedPassword=req.postDataJSON().password;return json(user)}
  if(path==='/rest/v1/user_roles')return json([{role:'recipient'}])
  if(path==='/rest/v1/rpc/get_intro_seen')return json(seen)
  if(path==='/rest/v1/rpc/get_avatar_preferences')return json([avatarSettings])
  if(path==='/rest/v1/rpc/set_avatar_preferences'){const v=req.postDataJSON();avatarSettings={avatar_style:v.p_style,avatar_background:v.p_background,avatar_festive:v.p_festive};return json(null)}
  if(path==='/rest/v1/rpc/request_coupon'){submissions.push(req.postDataJSON() as Record<string,unknown>);committed=true;if(submissions.length===1)return route.abort('failed');return json({id:'test-request'})}
  if(path==='/rest/v1/rpc/get_audio_settings')return json([{volume:0.5,muted:false}])
  if(path==='/rest/v1/rpc/set_audio_settings')return json(null)
  if(path==='/rest/v1/music_tracks')return json({id:'track-1',title:'Pista de prueba',object_path:'test/audio'})
  if(path==='/rest/v1/rpc/get_reminder_preference')return json(reminders)
  if(path==='/rest/v1/rpc/set_reminder_preference'){if(reminderFails)return json({message:'unavailable'},503);reminders=req.postDataJSON().p_enabled as boolean;return json(null)}
  if(path==='/rest/v1/rpc/secret_progress'){progressCalls++;if(progressCalls===1){await oldProgress;oldProgressReleased=true;return json([{discovered:false,completed:0,unlocked:false}])}return json([{discovered,completed:unlocked?30:2,unlocked}])}
  if(path==='/rest/v1/rpc/discover_secret'){discoverCalls++;discovered=true;return json(null)}
  if(path==='/rest/v1/rpc/read_secret_reward'){secretReads++;if(secretReads===1){await rewardWait;return json('Respuesta anterior')}return json('Contenido de prueba'+(audit?'':'\n\n'+('Una línea para probar la lectura en una pantalla pequeña. '.repeat(14))+'\nFin de la prueba'))}
  if(path==='/rest/v1/rpc/verify_recipient_pin'){pinCalls++;if(audit&&pinCalls===1)await hold;return json(pinCalls===1?'invalid':'ok')}
  if(path==='/rest/v1/rpc/get_experience_progress')return json(2)
  if(path==='/rest/v1/rpc/get_coupon_states')return json([{coupon_id:4,state:'completed',already_completed:true},{coupon_id:1,state:'confirmed',already_completed:false},{coupon_id:2,state:'rescheduled',already_completed:false},{coupon_id:3,state:committed?'requested':'available',already_completed:false}])
  if(path==='/rest/v1/rpc/mark_intro_seen'){markCalls++;if(markCalls===1)return route.abort('failed');seen=true;return json(null)}
  if(path==='/rest/v1/media_assets'){const section=new URL(req.url()).searchParams.get('section');if(!section&&denyLibrary)return json({message:'denied'},403);return json(section==='eq.home'?[{...photo,id:'home-duplicate',object_path:'user/home-duplicate',caption:'Foto repetida'},{...photo,id:'home-photo',object_path:'user/home-photo',content_hash:'home-hash',caption:'Recuerdo del inicio'}]:section?[photo,{...photo,id:'photo-duplicate',object_path:'user/photo-duplicate'}]:[{...photo,id:'avatar',object_path:'user/art-avatar',section:'avatar',state:'published'},{...photo,id:'art',object_path:'user/art-coupon',section:'coupon',coupon_id:2,state:'published'}])}
  if(path==='/storage/v1/object/sign/xodo-private'&&req.method()==='POST'){
   return json(req.postDataJSON().paths.map((path:string)=>({path,signedURL:'/object/sign/xodo-private/story?token=test'})))
  }
  if(path.startsWith('/storage/v1/object/sign/xodo-audio/')&&req.method()==='POST')return json({signedURL:'/object/sign/xodo-audio/test?token=test'})
  if(path.startsWith('/storage/v1/object/sign/')&&req.method()==='POST'){if(!path.includes('home-photo')&&!path.includes('art-'))signCalls++;return json({signedURL:'/object/sign/xodo-private/story?token=test'})}
  if(path.startsWith('/storage/v1/object/sign/')&&req.method()==='GET')return route.fulfill({status:200,contentType:'image/webp',path:'src/art/present.webp'})
  if(path==='/rest/v1/coupons')return json([{id:1,name:'Una cita de película',experience:'Cine',category:'Salidas',notice_hours:48,revision:1,unlimited:false},{id:2,name:'Un cafecito contigo',experience:'Cafetería',category:'Salidas',notice_hours:48,revision:1,unlimited:false},{id:4,name:'Pizza para dos',experience:'Pizza',category:'Salidas',notice_hours:48,revision:1,unlimited:false},{id:3,name:'Una mesa para dos',experience:'Restaurante',category:'Salidas',notice_hours:168,revision:1,unlimited:false}])
  if(path==='/rest/v1/coupon_requests')return json([{id:'request-1',coupon_id:1,status:'confirmed',scheduled_for:confirmedAt,proposed_for:null,proposed_by:null},{id:'request-2',coupon_id:2,status:'rescheduled',scheduled_for:confirmedAt,proposed_for:proposalAt,proposed_by:user.id}])
  if(path==='/rest/v1/notifications')return json(newNotice?[{id:'notice-2',kind:'confirmed',request_id:'request-1',created_at:new Date().toISOString(),read_at:null},{id:'notice-1',request_id:'request-2',kind:'album_photo',created_at:new Date().toISOString(),read_at:null}]:[])
  if(path==='/rest/v1/coupon_completions')return json(albumOpened?[{coupon_id:4},{coupon_id:2}]:[{coupon_id:4}])
  return json({message:'unused'},404)
 })
 await page.goto('./');await page.locator('.crystal-gift img').evaluate(img=>(img as HTMLImageElement).decode());await capture('welcome');await page.getByRole('button',{name:'Abrir mi sorpresa'}).click();await page.getByRole('button',{name:'Entrar a Xodó'}).click()
 await page.getByLabel('Correo electrónico').fill(user.email);await page.getByLabel('Contraseña').fill('test');await page.getByRole('button',{name:'Entrar',exact:true}).click()
 await expect(page.getByRole('button',{name:'Dígito 1',exact:true})).toBeFocused()
 await page.keyboard.press('3')
 await expect(page.locator('.pin-dots .filled')).toHaveCount(1)
 await expect(page.locator('.pin-inner')).toHaveCSS('opacity','1')
 await capture('pin')
 await page.keyboard.press('Backspace')
 await expect(page.locator('.pin-dots .filled')).toHaveCount(0)
 const keyboard=test.info().project.name.startsWith('webkit')
 async function enter(code:string){
  for(const digit of code){
   if(keyboard)await page.keyboard.press(digit)
   else await page.getByRole('button',{name:'Dígito '+digit,exact:true}).click()
  }
 }
 await enter('0000')
 if(audit){await expect(page.getByText('Comprobando…')).toBeVisible();await capture('loading');ready()}
 await expect(page.getByRole('status')).toContainText('no coincide')
 await expect(page.getByRole('button',{name:keyboard?'Dígito 1':'Dígito 0',exact:true})).toBeFocused()
 await capture('pin-error')
 await enter('2468')
 await expect(page.getByRole('button',{name:'Saltar introducción'})).toBeVisible()
 await expect(page.getByRole('button',{name:'Reproducir música'})).toBeVisible()
 expect(await page.evaluate(()=>(window as unknown as {__musicPlays:{count:number}}).__musicPlays.count)).toBe(0)
 await page.getByRole('button',{name:'Reproducir música'}).click()
 await expect(page.getByRole('button',{name:'Pausar música'})).toBeVisible()
 const controls=page.getByRole('button',{name:'Controles de música'})
 await controls.click()
 await page.getByRole('button',{name:'Silenciar música'}).click()
 await expect(controls).toHaveAttribute('aria-expanded','true')
 await expect(page.getByRole('button',{name:'Activar sonido'})).toBeVisible()
 await controls.click()
 await expect(controls).toHaveAttribute('aria-expanded','false')
 expect(pinCalls).toBe(2)
 await expect(page.locator('[data-story-frame] .story-image img')).toHaveCount(1)
 await expect(page.locator('[data-story-frame] .story-image svg')).toHaveCount(11)
 if(audit){
  const photo=page.locator('[data-story-frame]').first()
  for(const point of [0,25,50,75,100,25]){
   await page.evaluate(p=>scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*p/100,behavior:'instant'}),point)
   if(point===25)await expect(photo).toHaveCSS('opacity','1')
   if(point===100)await expect(photo).toHaveCSS('opacity','0')
   await capture('intro-'+point)
  }
 }
 await expect(page.getByAltText('Nuestro recuerdo')).toHaveCount(1)
 expect(signCalls).toBe(1)
 await page.getByRole('button',{name:'Saltar introducción'}).click()
 await expect(page.getByRole('button',{name:'Ver nuestra historia'})).toBeVisible();expect(markCalls).toBe(1)
 await expect(page.getByAltText('Recuerdo del inicio')).toBeVisible()
 const nav=page.getByRole('navigation',{name:'Mi espacio'})
 await nav.getByRole('link',{name:'Inicio'}).click()
 await capture('home')
 await nav.getByRole('link',{name:'Cupones'}).click()
 await capture('collection')
 const pizza=page.getByRole('button',{name:/Pizza para dos/})
 const seals=page.locator('.foil[data-phase] .seal')
 await expect(seals).toHaveText(['Confirmado','Cambio pendiente','Completado','Disponible'])
 expect(await seals.evaluateAll(items=>new Set(items.map(i=>getComputedStyle(i).color)).size)).toBe(4)
 await expect(seals.locator('span svg')).toHaveCount(4)
 await expect(page.locator('.foil[data-phase] .reverse .primary')).toHaveCount(1)
 await pizza.scrollIntoViewIfNeeded()
 await pizza.screenshot({path:test.info().outputPath('completed.png')})
 if(audit){
  await pizza.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  const box=await pizza.boundingBox()
  if(!box)throw Error('Cupón sin dimensiones')
  await page.mouse.move(box.x+35,box.y+90)
  const card=page.locator('.foil').filter({has:pizza})
  const first=await card.evaluate(el=>getComputedStyle(el).getPropertyValue('--lx'))
  await page.mouse.move(box.x+195,box.y+172)
  await expect.poll(()=>card.evaluate(el=>getComputedStyle(el).getPropertyValue('--lx'))).not.toBe(first)
  await capture('foil')
 }
 await pizza.click()
 if(audit){
  await expect(page.locator('.foil[data-back=true] .rotor')).toHaveCSS('transform',/matrix3d\(-1\.025/)
  await capture('back')
  const albumButton=page.getByRole('button',{name:'Ver recuerdos de este momento'})
  await expect.poll(()=>albumButton.evaluate(el=>{
    const rect=el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2))
  })).toBe(true)
 }
 await page.getByRole('button',{name:'Ver recuerdos de este momento'}).click()
 await expect(page.getByRole('combobox',{name:'Ver recuerdos',exact:true})).toHaveValue('4')
 await expect(page.getByText('Aún no hay fotos de este momento.')).toBeVisible()
 await nav.getByRole('link',{name:'Cupones'}).click()
 await page.getByRole('button',{name:/004.*Volver/}).click()
 await expect(page.locator('.obverse .artwork-image')).toHaveCount(1)
 await nav.getByRole('link',{name:'Ajustes'}).click()
 const portrait=page.getByRole('checkbox',{name:/Usar mi retrato/})
 await portrait.check()
 await expect(page.getByAltText('Mi retrato privado')).toHaveCount(1)
 await portrait.uncheck()
 await expect(page.getByAltText('Mi retrato privado')).toHaveCount(0)
 await page.getByRole('combobox',{name:'Compañero'}).selectOption('cat')
 await page.getByLabel('Color de fondo').selectOption('rose')
 await page.getByLabel('Gorro navideño').check()
 await page.getByRole('button',{name:'Guardar personalización'}).click()
 await expect(page.getByText('Personalización guardada.')).toBeVisible()
 expect(avatarSettings).toEqual({avatar_style:'cat',avatar_background:'rose',avatar_festive:true})
 await expect(page.getByRole('region',{name:'Inicio de Damari'}).getByRole('img',{name:'Compañero gatito'})).toBeVisible()
 newNotice=true
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
 await expect(page.getByText('Nueva fotografía de una experiencia',{exact:false})).toBeVisible()
 await controls.click()
 await expect(page.getByRole('button',{name:'Pausar música'})).toBeVisible()
 await controls.click()
 await page.getByRole('button',{name:'Una pequeña estrella'}).click()
 await expect(page.getByRole('dialog')).toContainText('2 de 30 momentos compartidos')
 await capture('secret-locked')
 expect(secretReads).toBe(0)
 releaseOldProgress();await expect.poll(()=>oldProgressReleased).toBe(true)
 await page.getByRole('dialog').getByRole('button',{name:'Cerrar'}).click()
 unlocked=true
 await page.getByRole('button',{name:'Una pequeña estrella'}).click()
 await expect(page.getByRole('dialog')).toContainText('Preparando este momento')
 await expect.poll(()=>secretReads).toBe(1)
 await page.keyboard.press('Escape')
 await expect(page.getByRole('dialog')).toHaveCount(0)
 await page.getByRole('button',{name:'Una pequeña estrella'}).click()
 await expect(page.getByRole('dialog')).toContainText('Contenido de prueba')
 releaseReward()
 await expect(page.getByRole('dialog')).not.toContainText('Respuesta anterior')
 await expect(page.locator('.secret-content')).toHaveCSS('opacity','1')
 await capture('secret-open')
 expect(secretReads).toBe(2);expect(discoverCalls).toBe(1)
 await page.getByRole('dialog').getByRole('button',{name:'Cerrar'}).click()
 await expect(page.getByRole('progressbar',{name:'2 de 30 experiencias completadas'})).toHaveAttribute('value','2')
 await expect(page.getByRole('button',{name:/Próxima cita.*Una cita de película/})).toBeVisible()
 if(audit){
  await nav.getByRole('link',{name:'Avisos'}).click()
  await capture('notices')
 }
 await page.locator('#avisos').getByRole('button',{name:'Ver cita'}).click()
 await expect(page.locator('#appointment-request-1')).toBeFocused()
 await capture('appointment')
 albumOpened=true
 await page.locator('#avisos').getByRole('button',{name:'Ver álbum'}).click()
 await expect(page.locator('#album-filter')).toBeFocused()
 await expect(page.locator('#album-filter')).toHaveValue('2')
 await expect(page.locator('#album-filter option:checked')).toHaveText('002 · Un cafecito contigo')
 await capture('album')
 await page.locator('#album-filter').selectOption('all')
 const toggle=page.getByRole('checkbox',{name:'Recordatorios internos de citas'})
 await expect(toggle).toBeChecked();await toggle.uncheck();await expect(toggle).not.toBeChecked();await expect.poll(()=>reminders).toBe(false)
 reminderFails=true;await expect(toggle).toBeEnabled();await toggle.click();await expect(page.getByText('No se pudo guardar la preferencia.')).toBeVisible();await expect(toggle).not.toBeChecked()
 await page.locator(`[data-date="${santiagoDate(confirmedAt)}"]`).click()
 await expect(page.locator('.calendar-detail')).toContainText('Cita confirmada')
 await page.locator(`[data-date="${santiagoDate(proposalAt)}"]`).click()
 await expect(page.locator('.calendar-detail')).toContainText('Propuesta · pendiente de aceptación')
 const originalMonth=await page.locator('.calendar-nav h3').textContent()
 await page.getByRole('button',{name:'Mes siguiente'}).click()
 expect(await page.locator('.calendar-nav h3').textContent()).not.toBe(originalMonth)
 await page.getByRole('button',{name:'Mes anterior'}).click()
 expect(await page.locator('.calendar-nav h3').textContent()).toBe(originalMonth)
 await page.locator('#calendario').screenshot({path:'test-results/calendar-mobile.png'})
 await page.getByRole('button',{name:/Nº 001.*Una cita de película/}).click()
 await expect(page.getByRole('region',{name:/Detalles de/})).toContainText('Confirmado')
 await expect(page.getByRole('button',{name:'Elegir fecha'})).toHaveCount(0)
 await page.keyboard.press('Escape')
 await page.getByRole('button',{name:/Nº 003.*Una mesa para dos/}).click()
 await expect(page.getByRole('region',{name:/Detalles de/})).toContainText('Disponible')
 await page.getByRole('button',{name:'Elegir fecha'}).click()
 await expect(page.getByRole('combobox',{name:'Experiencia',exact:true})).toHaveValue('3')
 await page.getByLabel('Fecha y hora en Santiago').fill('2099-05-10T12:00')
 await page.getByRole('button',{name:'Enviar solicitud'}).click()
 await expect(page.getByText('No pudimos confirmar la operación.',{exact:false})).toBeVisible()
 await page.getByRole('button',{name:'Enviar solicitud'}).click()
 await expect(page.getByText('Solicitud enviada.')).toBeVisible()
 await expect(page.locator('.foil[data-phase=requested] .seal')).toHaveText('Solicitado')
 await expect(page.locator('.foil[data-phase] .reverse .primary')).toHaveCount(0)
 expect(submissions).toHaveLength(2);expect(submissions[1]).toEqual(submissions[0])
 await page.getByLabel('Nueva contraseña',{exact:true}).fill('prueba-nueva-123')
 await page.getByLabel('Repetir contraseña').fill('prueba-nueva-123')
 await page.getByRole('button',{name:'Guardar contraseña'}).click()
 await expect(page.getByText('Contraseña actualizada.')).toBeVisible()
 expect(updatedPassword).toBe('prueba-nueva-123')
 await expect(page.getByLabel('Nueva contraseña',{exact:true})).toHaveValue('')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
 await page.screenshot({path:'test-results/recipient-home.png'})
 await expect(page.getByRole('alert')).toContainText('No se pudo guardar')
 await page.getByRole('button',{name:'Ver nuestra historia'}).click()
 await expect(page.getByRole('button',{name:'Saltar introducción'})).toBeVisible()
 expect(signCalls).toBe(2)
 await page.getByRole('button',{name:'Saltar introducción'}).click()
 await expect(page.getByRole('button',{name:'Ver nuestra historia'})).toBeVisible();expect(markCalls).toBe(2);expect(seen).toBe(true)
 await expect(page.locator('.obverse .artwork-image')).toHaveCount(1)
 await portrait.check()
 await expect(page.getByAltText('Mi retrato privado')).toHaveCount(1)
 denyLibrary=true
 await page.getByRole('button',{name:'Actualizar biblioteca'}).click()
 await expect(page.getByText('No se pudo cargar la biblioteca. Inténtalo nuevamente.')).toBeVisible()
 await expect(page.locator('.artwork-image,.media-preview')).toHaveCount(0)
 await expect(page.locator('[data-art="2"]')).toHaveCount(1)
 denyLibrary=false
 await page.getByRole('button',{name:'Actualizar biblioteca'}).click()
 await expect(page.locator('.obverse .artwork-image')).toHaveCount(1)
 await expect(page.getByText('No se pudo cargar la biblioteca. Inténtalo nuevamente.')).toHaveCount(0)
 if(!audit){
  const background=async(ms:number)=>page.evaluate(elapsed=>{
   const now=Date.now
   try{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
    Date.now=()=>now()+elapsed
    Reflect.deleteProperty(document,'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
   }finally{Date.now=now;Reflect.deleteProperty(document,'hidden')}
  },ms)
  await background(10000)
  await expect(nav).toBeVisible()
  await background(301000)
  await expect(page.getByRole('button',{name:'Dígito 1',exact:true})).toBeVisible()
  await expect(page.locator('.foil,.artwork-image,.media-preview,audio')).toHaveCount(0)
  await enter('2468')
  await expect(nav).toBeVisible()
  expect(pinCalls).toBe(3)
 }
 await page.getByRole('button',{name:'Salir',exact:true}).click()
 await expect(page.getByRole('button',{name:'Abrir mi sorpresa'})).toBeVisible()
 await expect(page.locator('.preview-link,[data-art]')).toHaveCount(0)
 await page.getByRole('button',{name:'Abrir mi sorpresa'}).click()
 await expect(page.getByRole('button',{name:'Entrar a Xodó'})).toBeVisible()
 await expect(page.getByText(/Ver la vista previa/)).toHaveCount(0)
 expect(errors).toEqual([])
 await expect(page.locator('.artwork-image,img[src*="/object/sign/"]')).toHaveCount(0)
})

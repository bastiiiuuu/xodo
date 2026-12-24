import {expect,test} from '@playwright/test'

test('el aviso del trabajador activo oculta el contenido recibido',async({page,context})=>{
 // CDP injects a push into the real worker. Capture the OS boundary without displaying a notification.

 const session=await context.newCDPSession(page)
 let registrationId=''
 session.on('ServiceWorker.workerRegistrationUpdated',({registrations})=>{
  for(const reg of registrations)if(reg.scopeURL==='http://127.0.0.1:5175/xodo/'&&!reg.isDeleted)registrationId=reg.registrationId
 })
 await session.send('ServiceWorker.enable')
 await page.goto('./')
 await page.evaluate(async()=>{await navigator.serviceWorker.ready})
 await expect.poll(()=>registrationId).not.toBe('')
 const worker=context.serviceWorkers().find(w=>w.url()===new URL('sw.js',page.url()).href)!
 await worker.evaluate(()=>{
  const sw=globalThis as unknown as {registration:ServiceWorkerRegistration,notice?:unknown}
  sw.registration.showNotification=async(title,options)=>{sw.notice={title,options}}
 })
 await session.send('ServiceWorker.deliverPushMessage',{origin:new URL(page.url()).origin,registrationId,data:JSON.stringify({title:'PRIVADO',body:'CITA DE PRUEBA',url:'https://example.invalid/'})})
 const icon=new URL('icons/icon-192.png',page.url()).href
 await expect.poll(()=>worker.evaluate(()=>(globalThis as unknown as {notice?:unknown}).notice))
  .toEqual({title:'Xodó',options:{body:'Tienes una novedad. Abre Xodó para verla.',tag:'xodo-update',icon,badge:icon}})
})

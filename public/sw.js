/* Only the static offline notice is cached; no API, media, HTML sessions or tokens. */
const PREFIX=`xodo-offline:${new URL(self.registration.scope).pathname}:`
const CACHE=`${PREFIX}v1`
const offline=new URL('offline.html',self.registration.scope).href
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.add(offline)))})
self.addEventListener('activate',event=>{event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))),self.clients.claim()]))})
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url),scope=new URL(self.registration.scope)
 if(event.request.method!=='GET'||event.request.mode!=='navigate'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return
 event.respondWith(fetch(event.request).catch(async()=>await caches.match(offline)||Response.error()))
})
// The notification deliberately ignores payloads: lock screens never show private details.
self.addEventListener('push',event=>{
 event.waitUntil(self.registration.showNotification('Xodó',{
  body:'Tienes una novedad. Abre Xodó para verla.',
  icon:new URL('icons/icon-192.png',self.registration.scope).href,
  badge:new URL('icons/icon-192.png',self.registration.scope).href,
  tag:'xodo-update'
 }))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const scope=new URL(self.registration.scope)
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  const existing=windows.find(client=>{try{const url=new URL(client.url);return url.origin===scope.origin&&url.pathname.startsWith(scope.pathname)}catch{return false}})
  if(existing){await existing.focus();return}
  await self.clients.openWindow(scope.href)
 })())
})

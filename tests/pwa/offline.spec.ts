import {test,expect} from '@playwright/test'
test('instalación bajo subdirectorio y aviso sin conexión sin datos privados en caché',async({page,context})=>{
 await page.goto('./')
 await expect(page.getByText('Esta vez,')).toBeVisible()
 const manifestHref=await page.locator('link[rel="manifest"]').getAttribute('href')
 expect(manifestHref).toBe('/xodo/manifest.webmanifest')
 const manifest=await (await page.request.get(manifestHref!)).json()
 expect(manifest.start_url).toBe('./');expect(manifest.scope).toBe('./')
 await expect.poll(()=>page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return r?.active?.scriptURL??''})).toContain('/xodo/sw.js')
 await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
 const entries=await page.evaluate(async()=>{const keys=await caches.keys();const result:string[]=[];for(const key of keys){const cache=await caches.open(key);for(const request of await cache.keys())result.push(new URL(request.url).pathname)}return result})
 expect(entries).toEqual(['/xodo/offline.html'])
 await context.setOffline(true)
 await page.goto('./')
 await expect(page.getByRole('heading',{name:'Volvemos en un momento.'})).toBeVisible()
 await context.setOffline(false)
})

test('la vista pública carga fuentes locales y respeta las restricciones del navegador',async({page})=>{
 const outside:string[]=[]
 const violations:string[]=[]
 page.on('request',request=>{
  const url=new URL(request.url())
  if(url.protocol.startsWith('http')&&url.origin!=='http://127.0.0.1:5175')outside.push(url.origin)
 })
 page.on('console',message=>{
  if(message.type()==='error'&&/Content Security Policy|Refused to/i.test(message.text()))violations.push(message.text())
 })
 await page.goto('./')
 await expect(page.locator('meta[name="referrer"]')).toHaveAttribute('content','no-referrer')
 await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content',/script-src 'self';/)
 await page.getByRole('button',{name:'Ver vista previa del diseño'}).click()
 await page.getByRole('button',{name:'Saltar introducción'}).click()
 await page.getByRole('button',{name:'Explorar mis momentos'}).click()
 await page.getByRole('button',{name:/Una cita de película/}).click()
 await expect(page.getByRole('region',{name:/Detalles de Una cita de película/})).toBeVisible()
 const fonts=await page.evaluate(async()=>{
  const faces=await Promise.all(['16px "DM Sans"','500 24px "Playfair Display"','italic 400 24px "Playfair Display"'].map(font=>document.fonts.load(font,'Xodó')))
  return faces.map(group=>group.some(face=>face.status==='loaded'))
 })
 expect(fonts).toEqual([true,true,true])
 expect(outside).toEqual([])
 expect(violations).toEqual([])
})

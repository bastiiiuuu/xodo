import {test,expect} from '@playwright/test'
test('mide la introducción local sin sesión ni recursos externos',async({page,baseURL})=>{
 const external:string[]=[]
 page.on('request',req=>{
  if(req.url().startsWith('http')&&!req.url().startsWith(baseURL!))external.push(new URL(req.url()).origin)
 })
 await page.goto('./')
 await expect(page.getByRole('button',{name:'Acceso de pruebas'})).toHaveCount(0)
 await page.getByRole('button',{name:'Ver vista previa del diseño'}).click()
 await page.locator('.story-stage').waitFor()
 await page.getByRole('button',{name:'Medir introducción'}).click()
 const result=page.getByRole('button',{name:/Mediana .* ms · P95/})
 await expect(result).toBeVisible({timeout:15000})
 console.log(await result.textContent())
 expect(external).toEqual([])
 expect(await page.evaluate(async()=>navigator.serviceWorker?(await navigator.serviceWorker.getRegistrations()).length:0)).toBe(0)
})

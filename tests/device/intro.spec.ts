import {test,expect} from '@playwright/test'
for(const [width,height] of [[390,844],[880,1307],[1408,779]]){
test('mide la introducción local sin sesión ni recursos externos a '+width,async({page,baseURL})=>{
 await page.setViewportSize({width,height})
 const external:string[]=[]
 page.on('request',req=>{
  if(req.url().startsWith('http')&&!req.url().startsWith(baseURL!))external.push(new URL(req.url()).origin)
 })
 await page.goto('./')
 const meter=page.locator('#device-measure')
 await expect(meter).toHaveCount(1)
 await expect(meter).toBeHidden()
 await expect(page.getByRole('button',{name:'Acceso de pruebas'})).toHaveCount(0)
 await page.getByRole('button',{name:'Ver vista previa del diseño'}).click()
 await page.locator('.story-stage').waitFor()
 await page.getByRole('button',{name:'Medir introducción'}).click()
 const result=page.getByRole('button',{name:/Mediana .* ms · P95/})
 await expect(result).toBeVisible({timeout:15000})
 console.log(await result.textContent())
 await page.getByRole('button',{name:'Saltar introducción'}).click()
 await expect(meter).toBeHidden()
 await page.setViewportSize({width:926,height:428})
 await page.getByRole('button',{name:'Explorar mis momentos'}).click()
 await expect(page.locator('.foil')).toHaveCount(30)
 expect(external).toEqual([])
 expect(await page.evaluate(async()=>navigator.serviceWorker?(await navigator.serviceWorker.getRegistrations()).length:0)).toBe(0)
})

}

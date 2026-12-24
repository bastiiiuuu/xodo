import { test, expect } from '@playwright/test'
for (const viewport of [{width:428,height:926},{width:390,height:844},{width:360,height:800},{width:800,height:1280},{width:1280,height:800},{width:1920,height:1080}]) {
 test(`vista previa y catálogo en ${viewport.width}x${viewport.height}`, async ({page}) => {
  await page.setViewportSize(viewport)
  await page.goto('/')
  await page.getByRole('button',{name:'Ver vista previa del diseño'}).click()
  await page.getByRole('button',{name:'Saltar introducción'}).click()
  await page.getByRole('button',{name:'Explorar mis momentos'}).click()
  await expect(page.locator('.foil')).toHaveCount(30)
  const art=page.locator('[data-art]>span')
  expect(await art.evaluateAll(items=>new Set(items.map(item=>getComputedStyle(item).background)).size)).toBe(30)
  if(viewport.width===390){
    await art.evaluateAll(items=>Promise.all(items.map(item=>{
      const img=new Image()
      img.src=getComputedStyle(item).backgroundImage.slice(5,-2)
      return img.decode()
    })))
    for(const id of [1,7,15,21,25,30])await page.locator('.foil').nth(id-1).screenshot({path:'test-results/coupon-'+id+'.png'})
  }
  await page.getByRole('button',{name:/Una cita de película/}).click()
  await expect(page.getByRole('region',{name:/Detalles de Una cita/})).toContainText('48 horas de anticipación')
  await expect(page.getByRole('region',{name:/Detalles de Una cita/})).toContainText('solicitudes todavía no están habilitadas')
  const rotor=page.locator('.rotor').first()
  const angle=()=>rotor.evaluate(el=>{const m=new DOMMatrix(getComputedStyle(el).transform);return m.m11/Math.hypot(m.m11,m.m13)})
  await expect.poll(angle).toBe(-1)
  await expect(page.locator('.obverse').first()).toHaveCSS('opacity','0')
  if(viewport.width===390)await page.locator('.foil').first().screenshot({path:'test-results/coupon-back.png'})
  await expect(page.getByRole('button',{name:/Una cita de película/})).toHaveCount(0)
  await expect(page.getByRole('button',{name:/Volver/}).filter({hasText:'001'})).toBeFocused()
  await page.keyboard.press('Escape')
  await expect.poll(angle).toBe(1)
  await expect(page.locator('.reverse').first()).toHaveCSS('opacity','0')
  await expect(page.getByRole('button',{name:/Una cita de película/})).toBeFocused()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
 })
}

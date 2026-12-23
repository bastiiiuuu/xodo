import { test, expect } from '@playwright/test'
for (const viewport of [{width:428,height:926},{width:390,height:844},{width:360,height:800},{width:800,height:1280},{width:1280,height:800},{width:1920,height:1080}]) {
 test(`vista previa y catálogo en ${viewport.width}x${viewport.height}`, async ({page}) => {
  await page.setViewportSize(viewport)
  await page.goto('/')
  await page.getByRole('button',{name:'Ver vista previa del diseño'}).click()
  await page.getByRole('button',{name:'Saltar introducción'}).click()
  await page.getByRole('button',{name:'Explorar mis momentos'}).click()
  await expect(page.locator('.coupon')).toHaveCount(30)
  await page.getByRole('button',{name:/Una cita de película/}).click()
  await expect(page.getByRole('dialog')).toContainText('48 horas de anticipación')
  await expect(page.getByRole('dialog')).toContainText('solicitudes todavía no están habilitadas')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
 })
}

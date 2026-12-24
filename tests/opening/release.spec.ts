import {test,expect} from '@playwright/test'
for(const invite of [false,true])test('apertura con reloj de servidor, invitación '+invite,async({page})=>{
 let open=false
 await page.setViewportSize({width:390,height:844})
 await page.route('https://xodo-test.invalid/rest/v1/rpc/xodo_opening_delay',route=>route.fulfill({json:open?0:3000}))
 const fragment=invite?'#invite='+'a'.repeat(64):''
 await page.goto('./'+fragment)
 await expect(page.getByRole('timer')).toBeVisible()
 await expect(page.locator('input,button')).toHaveCount(0)
 expect(new URL(page.url()).hash).toBe(fragment)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await page.reload()
 await expect(page.getByRole('timer')).toBeVisible()
 open=true
 await page.evaluate(()=>window.dispatchEvent(new Event('online')))
 if(invite){
  await expect(page.getByRole('heading',{name:'Iniciar sesión'})).toBeVisible()
  expect(new URL(page.url()).hash).toBe('')
 }else await expect(page.getByRole('button',{name:'Abrir mi sorpresa'})).toBeVisible()
})

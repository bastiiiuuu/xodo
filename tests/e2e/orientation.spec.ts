import {test,expect} from '@playwright/test'

test.use({hasTouch:true,viewport:{width:800,height:1280}})
test('el cupón abierto sigue al alcance al girar la tablet',async({page})=>{
 await page.goto('/')
 for(const name of ['Ver vista previa del diseño','Saltar introducción','Explorar mis momentos']){
  await page.getByRole('button',{name}).tap()
 }
 const card=page.locator('.foil').nth(23)
 await card.scrollIntoViewIfNeeded()
 await card.locator('.obverse').tap()
 const close=card.getByRole('button',{name:/Volver/})
 await expect(close).toBeFocused()
 await expect(card.locator('.rotor')).toHaveCSS('transform',/matrix3d\(-1\.025/)
 for(const viewport of [{width:1280,height:800},{width:800,height:1280}]){
  await page.setViewportSize(viewport)
  await expect.poll(()=>close.evaluate(el=>{
   const rect=el.getBoundingClientRect()
   return el.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2))
  })).toBe(true)
  await expect(card).toBeInViewport({ratio:.95})
  await expect(close).toBeFocused()
 }
 await close.tap()
 await expect(card.locator('.obverse')).toBeFocused()
})

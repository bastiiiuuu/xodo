import {expect,test} from '@playwright/test'

test.use({hasTouch:true,viewport:{width:360,height:800}})
for(const reducedMotion of ['reduce','no-preference'] as const){
 test('contacto y giro con movimiento '+reducedMotion,async({page})=>{
  await page.emulateMedia({reducedMotion})
  await page.goto('/')
  for(const name of ['Ver vista previa del diseño','Saltar introducción','Explorar mis momentos']){
   await page.getByRole('button',{name}).tap()
  }
  const card=page.locator('.foil').first()
  const front=card.locator('.obverse')
  const back=card.locator('.reverse')
  // WebKit can synthesize mouse movement under the last tap while scrolling.
  await page.mouse.move(1,1)
  await card.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  const light=()=>front.evaluate(el=>getComputedStyle(el).backgroundImage)
  const initial=await light()
  await front.dispatchEvent('pointerdown',{pointerType:'touch',clientX:90,clientY:350})
  expect(await light()).not.toEqual(initial)
  // El contacto puede salir de la tarjeta mientras conserva la captura.
  await front.dispatchEvent('pointermove',{pointerType:'touch',clientX:800,clientY:-100})
  await expect(card).toHaveCSS('--yaw','5deg')
  await expect(card).toHaveCSS('--pitch','4.5deg')
  if(reducedMotion==='reduce')await expect(card.locator('.tilt')).toHaveCSS('transform','none')
  await front.dispatchEvent('pointercancel',{pointerType:'touch'})
  expect(await light()).toEqual(initial)
  await expect(card.locator('.rotor')).toHaveCSS('transition-duration',reducedMotion==='reduce'?/^0(?:\.0+)?s$|^0\.00001s$/: '0.74s')
  await front.tap()
  await expect(back).toHaveCSS('opacity','1')
  await expect(front).toHaveJSProperty('inert',true)
  await front.evaluate(el=>(el as HTMLElement).focus())
  await expect(front).not.toBeFocused()
  await back.getByRole('button',{name:/Volver/}).tap()
  await expect(front).toHaveCSS('opacity','1')
  await expect(back).toHaveJSProperty('inert',true)
 })
}

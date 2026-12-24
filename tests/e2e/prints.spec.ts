import {expect,test} from '@playwright/test'
test('doce ilustraciones distintas acompañan la historia sin fotos privadas',async({page})=>{
 await page.setViewportSize({width:360,height:800})
 await page.goto('/')
 await page.getByRole('button',{name:'Ver vista previa del diseño'}).click()
 const prints=page.locator('[data-story-frame] .story-image svg')
 await expect(prints).toHaveCount(12)
 expect(await prints.evaluateAll(items=>new Set(items.map(item=>item.querySelector('g')?.innerHTML)).size)).toBe(12)
 for(const [scene,percent] of [23,46,69].entries()){
  await page.evaluate(p=>window.scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*p/100,behavior:'instant'}),percent)
  const frames=page.locator('[data-story-scene]').nth(scene).locator('[data-story-frame]')
  for(let i=0;i<4;i++){
   await expect(frames.nth(i)).toHaveCSS('opacity','1')
   await expect(frames.nth(i)).toBeInViewport({ratio:.95})
  }
  await page.screenshot({path:test.info().outputPath('prints-'+scene+'.jpg')})
 }
})

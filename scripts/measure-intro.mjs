import {preview} from 'vite'
import {chromium,webkit} from 'playwright'

// Exercise the production bundle on loopback, with no real user session.
const server=await preview({preview:{host:'127.0.0.1',port:4188,strictPort:true}})
try{
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch()
  try{
   const page=await browser.newPage({viewport:{width:390,height:844}})
   await page.goto(server.resolvedUrls.local[0])
   await page.getByRole('button',{name:'Ver vista previa del diseño'}).click()
   await page.locator('.story-stage').waitFor()
   await page.evaluate(()=>document.fonts.ready)
   const data=await page.evaluate(async()=>{
    const times=[]
    const end=document.documentElement.scrollHeight-innerHeight
    if(end<innerHeight*3)throw Error('Secuencia de desplazamiento ausente')
    for(let i=0;i<=180;i++){
     await new Promise(resolve=>requestAnimationFrame(t=>{times.push(t);resolve()}))
     scrollTo(0,end*i/180)
    }
    const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
    return {samples:gaps.length,medianMs:gaps[90],p95Ms:gaps[170],over33ms:gaps.filter(t=>t>33.4).length}
   })
   console.log(engine.name(),data)
  }finally{await browser.close()}
 }
}finally{await server.close()}

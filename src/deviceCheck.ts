export function installFrameCheck(){
 const start=document.createElement('button')
 start.style.cssText='position:fixed;z-index:9999;bottom:calc(8px + env(safe-area-inset-bottom));left:12px;max-width:calc(100vw - 24px);background:#241338;color:#fff;border:1px solid #ebcb96;border-radius:14px;padding:12px;font:14px system-ui'
 start.textContent='Medir introducción'
 const style=document.createElement('style')
 style.textContent='body:not(:has(.story-stage)) #device-measure{display:none}'
 document.head.append(style)
 start.id='device-measure'
 document.body.append(start)
 start.onclick=async()=>{
  if(!document.querySelector('.story-stage')){
   start.textContent='Abre la vista previa y toca aquí'
   return
  }
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   start.textContent='Movimiento reducido activo'
   return
  }
  start.disabled=true
  start.textContent='Midiendo…'
  try{
   await document.fonts.ready
   const width=innerWidth,height=innerHeight
   const end=document.documentElement.scrollHeight-height
   const gaps:number[]=[]
   let previous=0
   for(let i=0;i<=180;i++){
    const now=await new Promise<number>(resolve=>requestAnimationFrame(resolve))
    if(document.hidden||innerWidth!==width||!document.querySelector('.story-stage')||end<=0){
     start.textContent='Prueba interrumpida. Repetir'
     return
    }
    if(i)gaps.push(now-previous)
    previous=now
    window.scrollTo({top:end*i/180,behavior:'instant'})
   }
   gaps.sort((a,b)=>a-b)
   start.textContent=width+' × '+height+' · Mediana '+((gaps[89]+gaps[90])/2).toFixed(1)+' ms · P95 '+gaps[170].toFixed(1)+' ms · Repetir'
  }finally{start.disabled=false}
 }
}

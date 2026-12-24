import {createContext, useContext, useEffect, useRef, useState, type ReactNode} from 'react'
import {Snowflake, X} from 'lucide-react'
import dates from './dates.webp'
import memories from './memories.webp'
import './globe.css'

const glass = import.meta.glob<string>('./globes/*.webp', {eager:true, import:'default'})
// One set of scenery for each row of five on the two original illustration sheets.
const scenes = [
  'teatro','cafe','japon','cocina','japon',
  'dulce','rosa','teatro','sol','invierno',
  'cocina','dulce','cafe','hogar','cocina',
  'hogar','cielo','teatro','rosa','sol',
  'invierno','japon','rosa','hogar','rosa',
  'dulce','invierno','cafe','teatro','cielo',
]
// Measured sprite centers, size of the source square and width inside the glass (%).
const framing = [
  [162,165,316,59],[480,165,316,58],[807,165,316,60],[1130,165,316,59],[1453,165,316,59],
  [153,480,316,57],[484,480,316,59],[806,480,316,58],[1127,480,316,61],[1444,480,316,58],
  [172,803,316,58],[488,803,301,57],[783,803,316,57],[1097,803,316,60],[1435,803,316,58],
  [163,158,316,60],[491,158,316,59],[804,158,316,60],[1130,158,316,58],[1449,158,316,60],
  [160,478,306,60],[482,480,316,60],[807,480,316,59],[1133,480,316,58],[1458,480,316,59],
  [163,802,316,59],[481,802,316,58],[791,802,316,59],[1126,802,316,59],[1443,802,316,60],
]

export function CouponArt({id}:{id:number}) {
  const ref=useRef<HTMLSpanElement>(null)
  useEffect(()=>{
    const node=ref.current
    if(!node||!('IntersectionObserver' in window))return
    const observer=new IntersectionObserver(([entry])=>{
      node.classList.toggle('in-view', entry.isIntersecting)
    })
    observer.observe(node)
    return ()=>observer.disconnect()
  },[])
  const i=id-1
  if(!framing[i])return null
  const [cx,cy,side,width]=framing[i]
  return <span ref={ref} className="cameo" aria-hidden="true" data-art={id}
    style={{backgroundImage:'url('+glass['./globes/'+scenes[i]+'.webp']+')'}}>
    <i className="flurry rear"/>
    <span className="vignette" style={{
      width:width+'%',
      backgroundImage:'url('+(i<15?dates:memories)+')',
      backgroundSize:1619/side*100+'% auto',
      backgroundPosition:(cx-side/2)/(1619-side)*100+'% '+(cy-side/2)/(971-side)*100+'%',
    }}/>
    <i className="flurry near"/>
  </span>
}

const Snow = createContext({enabled:false,toggle:()=>{}})

export function SnowCollection({children,filters}:{children:ReactNode;filters:ReactNode}){
  const [enabled,setEnabled]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    function update(){setEnabled(!media.matches)}
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  return <Snow.Provider value={{enabled,toggle:()=>setEnabled(old=>!old)}}>
    <div className="catalog-tools">{filters}<SnowControl/></div>
    <div className="coupon-grid" data-snow={enabled}>{children}</div>
  </Snow.Provider>
}

function SnowControl(){
  const {enabled,toggle}=useContext(Snow)
  return <button type="button" className="snow-toggle" aria-pressed={enabled}
    onClick={toggle} title={enabled?'Pausar nieve':'Activar nieve'}>
    <Snowflake size={16} aria-hidden="true"/> Nieve
  </button>
}

export function GlobeViewer({id,name,onClose}:{id:number;name:string;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const {enabled}=useContext(Snow)
  useEffect(()=>{dialog.current?.showModal()},[])
  function shake(){
    const node=dialog.current
    if(!node||!enabled)return
    for(const layer of node.querySelectorAll('.flurry')){
      layer.animate([{rotate:'0deg'},{rotate:'34deg'},{rotate:'-10deg'},{rotate:'3deg'},{rotate:'0deg'}],
        {duration:1550,easing:'ease-out'})
    }
  }
  return <dialog className="globe-viewer" data-snow={enabled} ref={dialog} onClose={onClose} aria-label={name}
    onClick={event=>{if(event.target===dialog.current)dialog.current.close()}}>
    <div>
      <button className="globe-close" aria-label="Cerrar" onClick={()=>dialog.current?.close()}><X size={20}/></button>
      <small>XODÓ　✦　{String(id).padStart(3,'0')}</small>
      <h2>{name}</h2>
      <button className="shake-globe" aria-label="Agitar la nieve" disabled={!enabled} onClick={shake}><CouponArt id={id}/></button>
      <SnowControl/>
      <p>Toca la esfera para agitar la nieve.</p>
    </div>
  </dialog>
}

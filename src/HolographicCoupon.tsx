import {ArtworkImage} from './private/Artwork'
import {CouponArt} from './art/CouponArt'
import {useEffect, useLayoutEffect, useRef, useState, type PointerEvent} from 'react'
import {BadgeCheck,CalendarCheck,CalendarClock,Clock,LockKeyhole,RotateCw,Sparkles} from 'lucide-react'
import {notice} from './coupons'
import './foil.css'

const statusIcons = {
  locked:LockKeyhole, available:Sparkles, requested:Clock,
  confirmed:CalendarCheck, rescheduled:CalendarClock, completed:BadgeCheck
}
const winterScenes = new Set([10,17,20,21,24,27,30])

function GlassSnow(){
  const layer = useRef<HTMLSpanElement>(null)
  useEffect(()=>{
    const node = layer.current
    if(!node || !('IntersectionObserver' in window))return
    const observer = new IntersectionObserver(([entry])=>{
      node.classList.toggle('falling',entry.intersectionRatio >= .5)
    },{threshold:.5})
    observer.observe(node)
    return ()=>observer.disconnect()
  },[])
  return <span className="glass-snow" ref={layer} aria-hidden="true"/>
}
export type CouponPhase = keyof typeof statusIcons

type Props = {
  phase?:CouponPhase
  coupon: {id:number; name:string; category:string; experience:string}
  image?:string
  hours:number
  status:string
  unlimited:boolean
  completed?:boolean
  preview?:boolean
  memories?:()=>void
  choose?:()=>void
}

function reflect(event:PointerEvent<HTMLElement>) {
  const node = event.currentTarget
  const box = node.getBoundingClientRect()
  const x = Math.min(1,Math.max(0,(event.clientX-box.left)/box.width))
  const y = Math.min(1,Math.max(0,(event.clientY-box.top)/box.height))
  node.style.setProperty('--lx', x*100+'%')
  node.style.setProperty('--ly', y*100+'%')
  node.style.setProperty('--pitch', (0.5-y)*9+'deg')
  node.style.setProperty('--yaw', (x-0.5)*10+'deg')
}
function reset(event:PointerEvent<HTMLElement>) {
  for (const key of ['--lx','--ly','--pitch','--yaw']) event.currentTarget.style.removeProperty(key)
}

export function HolographicCoupon({coupon:c,image,hours,status,phase,unlimited,completed,preview,choose,memories}:Props) {
  const [back,setBack] = useState(false)
  const frontButton = useRef<HTMLButtonElement>(null)
  const returnButton = useRef<HTMLButtonElement>(null)
  const changing = useRef(false)
  function turn(value:boolean) { changing.current=true; setBack(value) }
  useLayoutEffect(()=>{
    if(changing.current){
      const button=(back?returnButton:frontButton).current
      button?.focus({preventScroll:true})
      const card=button?.closest('article')
      if(back&&card){
        const bounds=card.getBoundingClientRect()
        if(bounds.top<86||bounds.bottom>window.innerHeight-104){
          card.scrollIntoView({block:'center',behavior:'instant'})
        }
      }
    }
    changing.current=false
  },[back])
  useLayoutEffect(()=>{
    if(!back)return
    const card=returnButton.current?.closest('article')
    if(!card)return
    let width=window.innerWidth
    let frame=0
    function realign(){
      if(width===window.innerWidth)return
      width=window.innerWidth
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>{
        if(!card?.contains(document.activeElement))return
        const bounds=card.getBoundingClientRect()
        if(bounds.top<86||bounds.bottom>window.innerHeight-104){
          card.scrollIntoView({block:bounds.height>window.innerHeight-190?'start':'center',behavior:'instant'})
        }
      })
    }
    window.addEventListener('resize',realign)
    return()=>{window.removeEventListener('resize',realign);cancelAnimationFrame(frame)}
  },[back])
  const StatusIcon = phase && statusIcons[phase]
  const serial = 'Nº '+String(c.id).padStart(3,'0')
  return <article className="foil" data-category={c.category} data-phase={phase} data-back={back}
    onPointerDown={reflect} onPointerMove={reflect} onPointerLeave={reset} onPointerCancel={reset}
    onPointerUp={e=>{if(e.pointerType!=='mouse')reset(e)}}
    onKeyDown={e=>{if(back && e.key==='Escape')turn(false)}}>
    <div className="tilt"><div className="rotor">
      <button className="plate obverse" ref={frontButton} inert={back} aria-hidden={back} onClick={()=>turn(true)}>
        <span className="serial">{serial}<span>{c.category}</span></span>
        {image && winterScenes.has(c.id)
          ? <span className="winter-glass">
              <ArtworkImage url={image}><CouponArt id={c.id}/></ArtworkImage>
              {!back && <GlassSnow/>}
            </span>
          : <ArtworkImage url={image}><CouponArt id={c.id}/></ArtworkImage>}
        <strong>{c.name}</strong><span>{c.experience}</span>
        <span className="seal" data-done={!!completed}><span>{StatusIcon&&<StatusIcon size={17} aria-hidden="true"/>}{status}</span><RotateCw size={18} aria-hidden="true"/></span>
      </button>
      <section className="plate reverse" aria-label={'Detalles de '+c.name} inert={!back} aria-hidden={!back}>
        <button ref={returnButton} onClick={()=>turn(false)} className="serial">{serial} · Volver <RotateCw size={18}/></button>
        <strong>{c.name}</strong><span>{c.experience}</span>
        <b>{notice(hours)} · {status}</b>
        <span>Desde el 1 de enero de 2027, sin vencimiento. Elegimos juntos según nuestro tiempo, presupuesto y ganas. Podemos reprogramar.</span>
        {unlimited&&<span>Los abrazos son ilimitados. {completed&&'Ya cuentan en nuestro progreso.'}</span>}
        {preview&&<span>Vista previa: las solicitudes todavía no están habilitadas.</span>}
        {completed&&memories&&<button className="secondary" onClick={memories}>Ver recuerdos de este momento</button>}
        {choose&&<button className="primary" onClick={()=>{turn(false);choose()}}>Elegir fecha</button>}
      </section>
    </div></div>
  </article>
}

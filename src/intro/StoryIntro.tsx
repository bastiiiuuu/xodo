import {useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ArrowDown,ArrowRight} from 'lucide-react'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {arrangePhotos,type StoryPhoto} from './photos'
import './story.css'
gsap.registerPlugin(ScrollTrigger)

const chapters=[
 {eyebrow:'LOS RECUERDOS QUE GUARDAMOS',title:'Un lugar para',em:'todos nuestros momentos.',text:'Las pequeñas cosas también hacen una gran historia.'},
 {eyebrow:'LA PRIMERA NAVIDAD JUNTOS',title:'De imaginarlo',em:'a tenerte cerquita.',text:'Cuatro Navidades deseando estar cerca. Esta vez, por fin, uno al lado del otro.'},
 {eyebrow:'Y TODO LO QUE VIENE',title:'Lo mejor de los recuerdos',em:'es seguir creándolos.',text:'Hay muchas páginas esperando que las llenemos juntos.'},
]
const captions=['Un lugar para nosotros','Una sonrisa tuya','Ese día especial','Nuestros pequeños planes','Cerquita de ti','Un recuerdo favorito','La magia de estar juntos','Uno de esos instantes','Nosotros, siempre','Las cosas sencillas','Más momentos así','Y los que nos esperan']

function Frame({photo,index}:{photo?:StoryPhoto;index:number}){
 const [failed,setFailed]=useState<string>()
 return <figure className={`story-frame frame-${index%4}`} data-story-frame>
  <div className="story-peg" aria-hidden="true"/><div className={`story-image shade-${index%6}`}>
   {photo&&photo.url!==failed?<img src={photo.url} alt={photo.alt} decoding="async" onError={()=>setFailed(photo.url)}/>:
    <svg viewBox="0 0 120 120" aria-hidden="true">
     <circle cx={28+index*17%65} cy={29+index*7%26} r={13+index%4*3} fill="#ffdfbb"/>
     <path d={`M0 94L${30+index*11%60} 43L120 90V120H0Z`} fill="#aa87b5"/>
     <path d="M0 94Q39 66 120 92V120H0Z" fill="#f7d8df"/>
     {[14,30,89,104].map((x,i)=><path key={x} transform={`translate(${x} ${95+i%2*13}) scale(${.45+(index+i)%4*.22})`} d="M0-53L-10-31H-6L-15-13H-10L-18 0H18L10-13H15L6-31H10Z" fill="#392744"/>)}
     <path d="M43 99V81L59 68L77 81V99Z" fill="#764653"/><path d="M39 82L59 65L81 82" stroke="#fff5e4" strokeWidth="5" fill="none"/><path d="M52 84h6v7h-6zm12 0h6v7h-6z" fill="#ffda83"/>
    </svg>}
  </div><figcaption>{captions[index]}</figcaption>
 </figure>
}
export function StoryIntro({onFinish,photos=[]}:{onFinish:()=>void;photos?:StoryPhoto[]}) {
 const root=useRef<HTMLElement>(null)
 const arranged=useMemo(()=>arrangePhotos(photos),[photos])
 useLayoutEffect(()=>{
  const stage=root.current!
  const match=gsap.matchMedia()
  match.add('(prefers-reduced-motion: no-preference) and (min-height: 601px)',()=>{
   const timeline=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
    trigger:stage,start:'top top',end:'bottom bottom',scrub:true,invalidateOnRefresh:true
   }})
   timeline.to(stage.querySelector('.intro-opening'),{autoAlpha:0,yPercent:-12,scale:1.13,duration:14},0)
   stage.querySelectorAll('[data-story-scene]').forEach((scene,i)=>{
    const start=10+i*23
    const lines=scene.querySelectorAll('.story-rope,.story-copy')
    timeline.fromTo(lines,{autoAlpha:0},{autoAlpha:1,duration:6},start)
      .to(lines,{autoAlpha:0,duration:6},start+18)
    scene.querySelectorAll('[data-story-frame]').forEach((frame,j)=>{
     const angle=[-7,4,-3,7][j]
     timeline.fromTo(frame,{autoAlpha:0,yPercent:24+j*5,rotation:-angle,scale:.8},
      {autoAlpha:1,yPercent:0,rotation:angle,scale:1,duration:7},start+j*.6)
      .to(frame,{rotation:angle*.6,duration:10},start+7+j*.6)
      .to(frame,{autoAlpha:0,yPercent:-32-j*14,xPercent:angle*3,rotation:angle*2,scale:j%2?.6:1.45,duration:6},start+18+j*.3)
    })
   })
   timeline.fromTo(stage.querySelector('.intro-end'),{autoAlpha:0},{autoAlpha:1,duration:15},77)
    .fromTo(stage.querySelector('.story-ticket'),{rotationY:-80,rotationZ:-15,yPercent:80,scale:.6},
      {rotationY:12,rotationZ:-6,yPercent:0,scale:1,duration:20,ease:'power2.out'},80)
  })
  return()=>match.revert()
 },[])
 return <main className="intro" ref={root}>
 <div className="story-stage">
  <header className="topbar"><span className="wordmark">xodó<span>✦</span></span><button className="text-button" onClick={onFinish}>Saltar introducción <ArrowRight size={15}/></button></header>
  <section className="intro-opening"><p className="eyebrow">NUESTRA NAVIDAD · 2026</p><h1>Cuatro Navidades<br/><em>soñando estar cerca.</em></h1><p>Y en la quinta, por fin, uno al lado del otro.</p><div className="scroll-cue">DESLIZA PARA DESCUBRIR <ArrowDown size={16}/></div></section>
  {chapters.map((chapter,scene)=><section className="story-scene" data-story-scene key={chapter.eyebrow} aria-label={chapter.eyebrow}>
   <div className="story-frames"><div className="story-rope"/><div className="story-rope"/>
   {Array.from({length:4},(_,i)=>{const index=scene*4+i;const photo=arranged[index];return <Frame key={index} index={index} photo={photo}/>})}</div>
   <div className="story-copy"><p className="eyebrow">{chapter.eyebrow}</p><h2>{chapter.title}<br/><em>{chapter.em}</em></h2>{scene===0&&arranged.length===0?<p>Aquí irán nuestras fotografías favoritas.</p>:<p>{chapter.text}</p>}</div>
  </section>)}
  <section className="intro-end"><p className="eyebrow">PARA TI, DAMARI</p><h2>Xodó</h2>
   <button className="story-ticket" onClick={onFinish} aria-label="Descubrir nuestros momentos"><small>EDICIÓN DE NAVIDAD · 2026</small><em>Treinta promesas</em><span>Descubrir nuestros momentos <ArrowRight size={17}/></span></button>
  </section>
 </div></main>
}

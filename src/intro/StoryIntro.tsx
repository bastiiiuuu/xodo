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
 const [failed,setFailed]=useState(false)
 return <figure className={`story-frame frame-${index%4}`} data-story-frame>
  <div className="story-peg" aria-hidden="true"/><div className={`story-image shade-${index%6}`}>
   {photo&&!failed?<img src={photo.url} alt={photo.alt} loading="lazy" decoding="async" onError={()=>setFailed(true)}/>:<span aria-label="Espacio para una fotografía">{['✧','✦','♡','✳'][index%4]}</span>}
  </div><figcaption>{captions[index]}</figcaption>
 </figure>
}
export function StoryIntro({onFinish,photos=[]}:{onFinish:()=>void;photos?:StoryPhoto[]}){
 const root=useRef<HTMLElement>(null)
 const arranged=useMemo(()=>arrangePhotos(photos),[photos])
 useLayoutEffect(()=>{
  if(!root.current)return
  const match=gsap.matchMedia()
  match.add('(prefers-reduced-motion: no-preference)',()=>{
   const scenes=gsap.utils.toArray<HTMLElement>('[data-story-scene]',root.current!)
   scenes.forEach(scene=>{
    const frames=gsap.utils.toArray<HTMLElement>('[data-story-frame]',scene)
    frames.forEach((frame,index)=>gsap.fromTo(frame,{y:index%2?50:90,rotation:index%2?5:-5,opacity:.45,scale:.94},{y:index%2?-38:-70,rotation:index%2?-2:2,opacity:1,scale:1,ease:'none',scrollTrigger:{trigger:scene,start:'top bottom',end:'bottom top',scrub:true,invalidateOnRefresh:true}}))
    gsap.fromTo(scene.querySelector('[data-story-copy]'),{y:45,opacity:.55},{y:-30,opacity:1,ease:'none',scrollTrigger:{trigger:scene,start:'top 85%',end:'bottom 30%',scrub:true}})
   })
  })
  return()=>match.revert()
 },[])
 return <main className="intro" ref={root}><header className="topbar"><span className="wordmark">xodó<span>✦</span></span><button className="text-button" onClick={onFinish}>Saltar introducción <ArrowRight size={15}/></button></header>
  <section className="intro-opening"><p className="eyebrow">UNA HISTORIA QUE CONTINÚA</p><h1>Cuatro Navidades<br/><em>soñando estar cerca.</em></h1><p>Y esta vez, por fin, uno al lado del otro.</p><div className="scroll-cue">DESLIZA PARA DESCUBRIR <ArrowDown size={16}/></div></section>
  {chapters.map((chapter,scene)=><section className="story-scene" data-story-scene key={chapter.eyebrow} aria-label={chapter.eyebrow}>
   <div className="story-light" aria-hidden="true"/><div className="story-rope" aria-hidden="true"/>
   <div className="story-frames">{Array.from({length:4},(_,i)=>{const index=scene*4+i;const photo=arranged[index];return <Frame key={`${index}:${photo?.id??'placeholder'}:${photo?.url??''}`} index={index} photo={photo}/>})}</div>
   <div className="story-copy" data-story-copy><p className="eyebrow">{chapter.eyebrow}</p><h2>{chapter.title}<br/><em>{chapter.em}</em></h2><p>{chapter.text}</p>{scene===0&&arranged.length===0&&<p className="story-placeholder-note">Aquí irán nuestras fotografías favoritas.</p>}</div>
  </section>)}
  <section className="intro-end"><p className="eyebrow">PARA TI, XODÓ</p><h2>Un año de momentos<br/><em>contigo.</em></h2><p>Treinta pequeñas promesas para vivir a nuestro ritmo.</p><button className="primary" onClick={onFinish}>Descubrir nuestros momentos <ArrowRight size={17}/></button></section>
 </main>
}

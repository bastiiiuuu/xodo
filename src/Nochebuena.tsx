import {useEffect,useState,type ReactNode} from 'react'
import gift from './art/present.webp'
import './Nochebuena.css'

export function Nochebuena({children}:{children:ReactNode}){
 const [seconds,setSeconds]=useState<number|null>(null)
 const [opening,setOpening]=useState(false)
 const [failed,setFailed]=useState(false)
 useEffect(()=>{
  let live=true,deadline=0,pending=false,lastCheck=-Infinity,finish=0
  const check=async()=>{
   if(!live||pending)return
   pending=true
   const signal=AbortSignal.timeout(10000)
   try{
    const res=await fetch(import.meta.env.VITE_SUPABASE_URL+'/rest/v1/rpc/xodo_opening_delay',{
     method:'POST',headers:{apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal})
    const value=await res.json()
    if(!res.ok||!Number.isInteger(value)||value<0)throw Error()
    if(!live)return
    if(value===0&&deadline>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     live=false;setFailed(false);setOpening(true)
     finish=window.setTimeout(()=>setSeconds(0),1050)
     return
    }
    deadline=performance.now()+value*1000
    setSeconds(value);setFailed(false)
    if(value===0)live=false
   }catch{if(live)setFailed(true)}
   finally{lastCheck=performance.now();pending=false}
  }
  const tick=()=>{
   if(!live)return
   const now=performance.now(),left=Math.ceil((deadline-now)/1000)
   if(left>0)setSeconds(left)
   if(now-lastCheck>=60000||(left<=0&&now-lastCheck>=(deadline?1000:5000)))void check()
  }
  const resume=()=>{if(!document.hidden)void check()}
  const timer=setInterval(tick,500)
  document.addEventListener('visibilitychange',resume)
  window.addEventListener('online',resume)
  void check()
  return()=>{live=false;clearTimeout(finish);clearInterval(timer);document.removeEventListener('visibilitychange',resume);window.removeEventListener('online',resume)}
 },[])
 if(seconds===0)return children
 const t=seconds??0
 return <main className="welcome noche" data-opening={opening}>
  <div aria-hidden="true" className="snow-dust">{Array.from({length:24},(_,i)=><i key={i} style={{left:(i*37%100)+'%',top:(i*61%100)+'%',animationDelay:-i*.6+'s'}}>✦</i>)}</div>
  <header className="welcome-header"><span className="wordmark">xodó<span>✦</span></span><span className="edition">NOCHEBUENA · 2026</span></header>
  <div className="welcome-body">
   <p className="pretitle">Para Damari</p>
   <div className="crystal-gift"><img src={gift} alt="Regalo de Navidad"/></div>
   <h1>{opening?<em>Para ti.</em>:<>Falta <em>poquito.</em></>}</h1>
   <p className="hero-copy">Tu sorpresa se abre el 24 de diciembre<br/>a las 23:00, hora de Santiago.</p>
   {!opening&&seconds!==null&&<div className="noche-time" role="timer">{[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map((v,i)=><span key={i}>{String(v).padStart(2,'0')}<small>{['Horas','Minutos','Segundos'][i]}</small></span>)}</div>}
   <p className="noche-note" role="status">{opening?'Abriendo tu regalo…':failed?'Revisando la conexión…':seconds===null?'Comprobando la hora…':'Cuando llegue la hora, se abrirá aquí mismo.'}</p>
  </div>
  <footer className="welcome-footer">HECHO CON AMOR <span>✦</span> PARA TI</footer>
 </main>
}

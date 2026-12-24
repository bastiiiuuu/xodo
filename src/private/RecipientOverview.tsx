import {ArtworkImage} from './Artwork'
import {CalendarDays,Heart,ArrowRight} from 'lucide-react'
import {useEffect,useState} from 'react'
import {christmasCountdown} from './christmas'
import {formatSantiago} from './dates'
import type {SupabaseClient} from '@supabase/supabase-js'
import {SecretMoment} from './SecretMoment'
import {AvatarPortrait} from './Avatar'
import type {AvatarSettings} from './avatarDefaults'
export type OverviewCoupon={id:number;name:string}
export type OverviewRequest={id:string;coupon_id:number;status:string;scheduled_for:string}
export function RecipientOverview({client,count,coupons,requests,avatar,portrait,preview=false}:{preview?:boolean;portrait?:string;client:SupabaseClient;count:number|null;coupons:OverviewCoupon[];requests:OverviewRequest[];avatar:AvatarSettings}){
 const [now,setNow]=useState(()=>new Date())
 const [homePhoto,setHomePhoto]=useState<{url:string;alt:string}|null>(null)
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),60000);return()=>window.clearInterval(timer)},[])
 useEffect(()=>{
  let active=true,version=0
  async function load(){
   const current=++version
   try{
    const [home,intro]=await Promise.all([
     client.from('media_assets').select('object_path,caption,content_hash').eq('section','home').eq('state','published').order('position').order('created_at').limit(30),
     client.from('media_assets').select('content_hash').eq('section','intro').eq('state','published').limit(100),
    ])
    if(home.error||intro.error)throw new Error('unavailable')
    const seen=new Set((intro.data??[]).map(row=>row.content_hash))
    const item=(home.data??[]).find(row=>!seen.has(row.content_hash))
    if(!item){if(active&&current===version)setHomePhoto(null);return}
    const signed=await client.storage.from('xodo-private').createSignedUrl(item.object_path,600)
    if(active&&current===version)setHomePhoto(signed.data?.signedUrl?{url:signed.data.signedUrl,alt:item.caption||'Un recuerdo nuestro'}:null)
   }catch{if(active&&current===version)setHomePhoto(null)}
  }
  void load()
  const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void load()},540000)
  const onVisible=()=>{if(document.visibilityState==='visible')void load()}
  document.addEventListener('visibilitychange',onVisible)
  return()=>{active=false;version++;window.clearInterval(timer);document.removeEventListener('visibilitychange',onVisible)}
 },[client])
 const christmas=christmasCountdown(now)
 const next=requests.filter(r=>r.status==='confirmed'&&new Date(r.scheduled_for).getTime()>now.getTime()).sort((a,b)=>Date.parse(a.scheduled_for)-Date.parse(b.scheduled_for))[0]
 const open=(id:string)=>document.getElementById(id)?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
 return <section id="inicio" className="recipient-overview" aria-label="Inicio de Damari"><div className="recipient-hero"><div><p className="eyebrow">UN AÑO DE MOMENTOS CONTIGO</p><h2>Hola, Damari<span className="pink">.</span><br/><em>Qué bonito tenerte aquí.</em></h2><p>La quinta Navidad de nuestro amor.<br/>La primera de muchas a tu lado.</p><button className="primary" onClick={()=>open('coleccion')}>Elegir un momento <ArrowRight size={16}/></button></div><div className="recipient-heart"><ArtworkImage url={portrait} alt="Mi retrato privado"><AvatarPortrait settings={avatar}/></ArtworkImage>{!preview&&<SecretMoment client={client} count={count}/>}</div></div>
 {homePhoto&&<figure className="home-memory"><img src={homePhoto.url} alt={homePhoto.alt}/><figcaption>Un pequeño recuerdo de nosotros</figcaption></figure>}
 <div className="recipient-summary"><article><p className="eyebrow">NUESTROS MOMENTOS</p><h3>{count===null?'—':count}<small> / 30</small></h3><p>Experiencias compartidas</p>{count!==null&&<div className="sky-progress"><progress max={30} value={count} aria-label={`${count} de 30 experiencias completadas`}/>{Array.from({length:30},(_,i)=><span key={i} aria-hidden="true" data-lit={i<count}>✦</span>)}</div>}</article><article><p className="eyebrow">PRÓXIMA NAVIDAD · {christmas.year}</p><h3>{christmas.days}<small>{christmas.days===1?' día':' días'}</small></h3><p>Para volver a celebrar juntos</p></article></div>
 <div className="recipient-links"><button onClick={()=>open('calendario')}><CalendarDays size={20}/><span><strong>Próxima cita</strong><small>{next?`${coupons.find(c=>c.id===next.coupon_id)?.name??'Nuestro momento'} · ${formatSantiago(next.scheduled_for)}`:'Elijamos nuestro próximo momento.'}</small></span><ArrowRight size={17}/></button><button onClick={()=>open('recuerdos')}><Heart size={20}/><span><strong>Nuestros recuerdos</strong><small>Un lugar para guardar lo vivido.</small></span><ArrowRight size={17}/></button></div></section>
}

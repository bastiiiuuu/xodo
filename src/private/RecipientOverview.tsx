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
export function RecipientOverview({client,count,coupons,requests,avatar}:{client:SupabaseClient;count:number|null;coupons:OverviewCoupon[];requests:OverviewRequest[];avatar:AvatarSettings}){
 const [now,setNow]=useState(()=>new Date())
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),60000);return()=>window.clearInterval(timer)},[])
 const christmas=christmasCountdown(now)
 const next=requests.filter(r=>r.status==='confirmed'&&new Date(r.scheduled_for).getTime()>now.getTime()).sort((a,b)=>a.scheduled_for.localeCompare(b.scheduled_for))[0]
 const open=(id:string)=>document.getElementById(id)?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
 return <section className="recipient-overview" aria-label="Inicio de Damari"><div className="recipient-hero"><div><p className="eyebrow">UN AÑO DE MOMENTOS CONTIGO</p><h2>Hola, Damari<span className="pink">.</span><br/><em>Qué bonito tenerte aquí.</em></h2><p>La quinta Navidad de nuestro amor.<br/>La primera de muchas a tu lado.</p><button className="primary" onClick={()=>open('coleccion')}>Elegir un momento <ArrowRight size={16}/></button></div><div className="recipient-heart"><AvatarPortrait settings={avatar}/><SecretMoment client={client} count={count}/></div></div>
 <div className="recipient-summary"><article><p className="eyebrow">NUESTROS MOMENTOS</p><h3>{count===null?'—':count}<small> / 30</small></h3><p>Experiencias compartidas</p>{count!==null&&<progress max={30} value={count} aria-label={`${count} de 30 experiencias completadas`}/>}</article><article><p className="eyebrow">PRÓXIMA NAVIDAD · {christmas.year}</p><h3>{christmas.days}<small> días</small></h3><p>Para volver a celebrar juntos</p></article></div>
 <div className="recipient-links"><button onClick={()=>open('calendario')}><CalendarDays size={20}/><span><strong>Próxima cita</strong><small>{next?`${coupons.find(c=>c.id===next.coupon_id)?.name??'Nuestro momento'} · ${formatSantiago(next.scheduled_for)}`:'Todavía no hay citas confirmadas.'}</small></span><ArrowRight size={17}/></button><button onClick={()=>open('recuerdos')}><Heart size={20}/><span><strong>Nuestros recuerdos</strong><small>Un lugar para guardar lo vivido.</small></span><ArrowRight size={17}/></button></div></section>
}

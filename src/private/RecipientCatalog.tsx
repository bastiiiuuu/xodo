import {SnowCollection} from '../art/CouponArt'
import {useState} from 'react'
import {HolographicCoupon,type CouponPhase} from '../HolographicCoupon'
import type {EditableCoupon} from './CatalogEditor'
export type PrivateCoupon=EditableCoupon & {unlimited:boolean}
export type CouponState={coupon_id:number;state:CouponPhase;already_completed:boolean}
const labels:Record<CouponState['state'],string>={locked:'Disponible desde 2027',available:'Disponible',requested:'Solicitado',confirmed:'Confirmado',rescheduled:'Cambio pendiente',completed:'Completado'}
export function RecipientCatalog({coupons,states,onChoose,onMemories,artwork,preview=false}:{preview?:boolean;artwork:Record<number,string>;onMemories:(id:number)=>void;coupons:PrivateCoupon[];states:CouponState[];onChoose:(coupon:PrivateCoupon)=>void}){
 const [category,setCategory]=useState('Todos')
 const categories=['Todos',...new Set(coupons.map(c=>c.category))]
 const visible=category==='Todos'?coupons:coupons.filter(c=>c.category===category)
 return <section id="coleccion" className="recipient-catalog"><div className="section-head"><div><p className="eyebrow">NUESTRA PEQUEÑA COLECCIÓN</p><h2>Momentos por vivir<span className="pink">.</span></h2></div><span className="collection-count">{coupons.length} EXPERIENCIAS</span></div><p>No son cosas. Son planes, risas y tiempo juntos.</p>
 <SnowCollection filters={<div className="filters" aria-label="Filtrar experiencias">{categories.map(c=><button key={c} className={c===category?'active':''} aria-pressed={c===category} onClick={()=>setCategory(c)}>{c}</button>)}</div>}>{visible.map(c=>{
   const status=states.find(s=>s.coupon_id===c.id)
   return <HolographicCoupon key={c.id} image={artwork[c.id]} coupon={c} hours={c.notice_hours} unlimited={c.unlimited}
    preview={preview} phase={status?.state} status={preview?'Vista previa':status?labels[status.state]:'Consultando estado'} completed={status?.already_completed||status?.state==='completed'} memories={()=>onMemories(c.id)}
    choose={status?.state==='available'?()=>onChoose(c):undefined}/>
 })}</SnowCollection></section>
}

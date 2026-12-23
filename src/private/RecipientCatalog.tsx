import {useEffect,useRef,useState} from 'react'
import {ArrowRight,Sparkles} from 'lucide-react'
import {notice} from '../coupons'
import type {EditableCoupon} from './CatalogEditor'
export type PrivateCoupon=EditableCoupon & {unlimited:boolean}
export type CouponState={coupon_id:number;state:'locked'|'available'|'requested'|'confirmed'|'rescheduled'|'completed';already_completed:boolean}
const labels:Record<CouponState['state'],string>={locked:'Disponible desde 2027',available:'Disponible',requested:'Solicitado',confirmed:'Confirmado',rescheduled:'Cambio pendiente',completed:'Completado'}
export function RecipientCatalog({coupons,states,onChoose}:{coupons:PrivateCoupon[];states:CouponState[];onChoose:(coupon:PrivateCoupon)=>void}){
 const [category,setCategory]=useState('Todos'),[selected,setSelected]=useState<PrivateCoupon|null>(null)
 const categories=['Todos',...new Set(coupons.map(c=>c.category))]
 const visible=category==='Todos'?coupons:coupons.filter(c=>c.category===category)
 return <section id="coleccion" className="recipient-catalog"><div className="section-head"><div><p className="eyebrow">NUESTRA PEQUEÑA COLECCIÓN</p><h2>Momentos por vivir<span className="pink">.</span></h2></div><span className="collection-count">{coupons.length} EXPERIENCIAS</span></div><p>No son cosas. Son planes, risas y tiempo juntos.</p>
 <div className="filters" aria-label="Filtrar experiencias">{categories.map(c=><button key={c} className={c===category?'active':''} aria-pressed={c===category} onClick={()=>setCategory(c)}>{c}</button>)}</div>
 <div className="coupon-grid">{visible.map(c=>{const status=states.find(s=>s.coupon_id===c.id);return <button key={c.id} className="coupon recipient-coupon" onClick={()=>setSelected(c)}><div className="coupon-top"><span>Nº {String(c.id).padStart(3,'0')}</span><Sparkles size={15}/></div><div className="coupon-symbol" aria-hidden="true">{['✧','♡','✳','✦','❋'][c.id%5]}</div><span className="coupon-category">{c.category}</span><h3>{c.name}</h3><p>{c.experience}</p><div className="coupon-bottom"><span>{status?labels[status.state]:'Consultando estado'}</span><ArrowRight size={15}/></div></button>})}</div>
 {selected&&<CouponDetail key={selected.id} coupon={selected} status={states.find(s=>s.coupon_id===selected.id)} onClose={()=>setSelected(null)} onChoose={()=>{onChoose(selected);setSelected(null)}}/>}</section>
}
function CouponDetail({coupon,status,onClose,onChoose}:{coupon:PrivateCoupon;status:CouponState|undefined;onClose:()=>void;onChoose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const node=dialog.current;if(node&&!node.open)node.showModal()},[])
 return <dialog ref={dialog} className="private-coupon-dialog" onClose={onClose} aria-labelledby="private-coupon-title"><button className="coupon-close" onClick={()=>dialog.current?.close()} aria-label="Cerrar">×</button><p className="eyebrow">MOMENTO Nº {String(coupon.id).padStart(3,'0')} · {coupon.category.toUpperCase()}</p><div className="dialog-symbol" aria-hidden="true">♡</div><h2 id="private-coupon-title">{coupon.name}<span className="pink">.</span></h2><p>{coupon.experience}</p><p>{notice(coupon.notice_hours)} · {status?labels[status.state]:'Consultando estado'}</p><p className="coupon-terms">Sin fecha de vencimiento. Cada plan depende de nuestro tiempo, presupuesto y ganas de ambos. Podemos reprogramar cuando lo necesitemos. {coupon.unlimited?'Los abrazos son ilimitados.':''}</p>{status?.already_completed&&coupon.unlimited&&<p>Este momento ya cuenta en nuestro progreso, y puedes volver a disfrutarlo.</p>}{status?.state==='available'&&<button className="primary" onClick={onChoose}>Elegir fecha <ArrowRight size={16}/></button>}</dialog>
}

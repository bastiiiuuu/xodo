import {useState,type FormEvent} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
export type EditableCoupon={id:number;name:string;experience:string;category:string;notice_hours:number;revision:number}
export function CatalogEditor({client,coupons,onSaved}:{client:SupabaseClient;coupons:EditableCoupon[];onSaved:()=>Promise<void>}){
 const [selected,setSelected]=useState<number|null>(null)
 const [saved,setSaved]=useState(false)
 const current=coupons.find(c=>c.id===selected)
 return <section className="private-panel"><h2>Editar experiencias</h2><label>Experiencia<select value={selected??''} onChange={event=>{setSaved(false);setSelected(event.target.value?Number(event.target.value):null)}}><option value="">Selecciona una experiencia</option>{coupons.map(c=><option key={c.id} value={c.id}>{String(c.id).padStart(3,'0')} · {c.name}</option>)}</select></label>{saved&&<p role="status">Cambios guardados.</p>}{current&&<CouponForm key={`${current.id}:${current.revision}`} client={client} coupon={current} onSaved={async()=>{await onSaved();setSaved(true)}}/>}</section>
}
function CouponForm({client,coupon,onSaved}:{client:SupabaseClient;coupon:EditableCoupon;onSaved:()=>Promise<void>}){
 const [name,setName]=useState(coupon.name),[experience,setExperience]=useState(coupon.experience),[category,setCategory]=useState(coupon.category),[hours,setHours]=useState(String(coupon.notice_hours))
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 async function submit(event:FormEvent){
  event.preventDefault();setError('')
  const n=Number(hours)
  if(!name.trim()||!experience.trim()||!category.trim()||!Number.isInteger(n)||n<0||n>8760){setError('Revisa los campos y la anticipación.');return}
  setBusy(true)
  const result=await client.rpc('edit_coupon',{p_id:coupon.id,p_expected_revision:coupon.revision,p_name:name,p_experience:experience,p_category:category,p_notice_hours:n})
  if(result.error){setError(result.error.code==='40001'?'La experiencia cambió en otra sesión. Actualiza el panel antes de volver a editar.':'No se pudieron guardar los cambios.');setBusy(false);return}
  await onSaved();setBusy(false)
 }
 return <form onSubmit={e=>void submit(e)}><label>Nombre<input value={name} maxLength={120} required onChange={e=>setName(e.target.value)}/></label><label>Descripción<textarea value={experience} maxLength={500} required onChange={e=>setExperience(e.target.value)}/></label><label>Categoría<input value={category} maxLength={80} required onChange={e=>setCategory(e.target.value)}/></label><label>Anticipación mínima en horas<input type="number" min="0" max="8760" step="1" value={hours} required onChange={e=>setHours(e.target.value)}/></label><p>La disponibilidad desde 2027, el consentimiento y el uso ilimitado del momento 21 no se modifican aquí.</p><button className="primary" disabled={busy}>Guardar experiencia</button>{error&&<p role="alert">{error}</p>}</form>
}

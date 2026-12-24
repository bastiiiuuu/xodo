import {useEffect,useState} from 'react'
import {formatSantiago,santiagoToInstant} from './dates'

type Appointment={
 id:string
 status:string
 scheduled_for:string
 proposed_for:string|null
 proposed_by:string|null
}
type Action='confirm'|'complete'|'accept'|'decline'|'cancel'|'propose'
type Props={
 request:Appointment
 name:string
 statusLabel:string
 admin:boolean
 userId:string
 busy:boolean
 onAction:(id:string,kind:Action,date:string|null)=>Promise<boolean>
}

export function AppointmentRow({request:r,name,statusLabel,admin,userId,busy,onAction}:Props){
 const [now,setNow]=useState(Date.now)
 const [date,setDate]=useState('')
 const [warning,setWarning]=useState('')
 const open=['requested','confirmed','rescheduled'].includes(r.status)
 const own=r.proposed_by===userId
 const expired=r.proposed_for!==null&&Date.parse(r.proposed_for)<=now
 const due=Date.parse(r.scheduled_for)<=now
 useEffect(()=>{
  if(!open)return
  const next=Math.min(...[r.scheduled_for,r.proposed_for].map(value=>value?Date.parse(value):NaN).filter(t=>t>now))
  if(!Number.isFinite(next))return
  const tick=()=>setNow(Date.now())
  const timer=window.setTimeout(tick,Math.min(86400000,Math.max(1,next-Date.now()+1)))
  document.addEventListener('visibilitychange',tick)
  return()=>{window.clearTimeout(timer);document.removeEventListener('visibilitychange',tick)}
 },[open,now,r.scheduled_for,r.proposed_for])

 async function change(kind:Action){
  if(busy)return
  setWarning('')
  let instant:string|null=null
  if(kind==='propose'){
   try{instant=santiagoToInstant(date)}
   catch{setWarning('Elige una fecha y hora válidas en Santiago.');return}
   if(Date.parse(instant)<=Date.now()){setWarning('Elige una fecha futura para la propuesta.');return}
  }
  if(await onAction(r.id,kind,instant))setDate('')
  else setWarning('No pudimos confirmar el cambio. Actualiza las citas antes de volver a intentarlo.')
 }
 const button=(kind:Action,label:string)=><button disabled={busy} onClick={()=>void change(kind)}>{label}</button>
 return <article id={'appointment-'+r.id} tabIndex={-1} className="request-row" aria-label={name}>
  <h3>{name}</h3>
  <p>{statusLabel} · {formatSantiago(r.scheduled_for)} (Santiago)</p>
  {r.proposed_for&&<p>Propuesta {own?'enviada':'recibida'} · {formatSantiago(r.proposed_for)} (Santiago)</p>}
  {expired&&<p>{own?'La propuesta venció. Puedes enviar una nueva.':'La propuesta venció. Recházala para volver a la fecha original.'}</p>}
  {open&&<div className="action-list">
   {admin&&r.status==='requested'&&!r.proposed_for&&button('confirm','Confirmar')}
   {admin&&r.status==='confirmed'&&due&&!r.proposed_for&&button('complete','Marcar completada')}
   {r.proposed_for&&!own&&<>
    {!expired&&button('accept','Aceptar propuesta')}
    {button('decline','Rechazar propuesta')}
   </>}
   {button('cancel','Cancelar solicitud')}
  </div>}
  {open&&(!r.proposed_for||own)&&<div className="proposal">
   <label>Proponer otra fecha en Santiago<input type="datetime-local" value={date} disabled={busy} onChange={e=>{setDate(e.target.value);setWarning('')}}/></label>
   {button('propose','Proponer fecha')}
  </div>}
  {warning&&<p role="alert">{warning}</p>}
 </article>
}

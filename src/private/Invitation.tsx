import {useState} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
export function InvitationAdmin({client}:{client:SupabaseClient}){
 const [link,setLink]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState('')
 async function create(){
  setBusy(true);setStatus('');setLink('')
  try{
   const {data,error}=await client.rpc('issue_recipient_invitation')
   if(error||typeof data!=='string'||!/^[0-9a-f]{64}$/.test(data)){setStatus('No se pudo crear el enlace. Comprueba que todavía no haya una destinataria vinculada.');return}
   const url=new URL(import.meta.env.BASE_URL,window.location.origin);url.hash=`invite=${data}`;setLink(url.href)
  }catch{setStatus('No se pudo crear el enlace.')}
  finally{setBusy(false)}
 }
 async function copy(){try{await navigator.clipboard.writeText(link);setStatus('Enlace copiado. Compártelo personalmente por un canal privado.')}catch{setStatus('No se pudo copiar. Selecciona el enlace para copiarlo manualmente.')}}
 return <section className="private-panel"><h2>Invitación privada</h2><p>El enlace dura 24 horas, funciona una sola vez y vincula una cuenta con correo confirmado. Crear otro invalida el anterior. Nadie lo recibe automáticamente.</p><button disabled={busy} onClick={()=>void create()}>Crear enlace privado</button>{link&&<><label>Enlace de un solo uso<input readOnly value={link} autoComplete="off" onFocus={e=>e.currentTarget.select()}/></label><button onClick={()=>void copy()}>Copiar enlace</button></>}<p role="status">{status}</p></section>
}
export function InvitationClaim({client,token,onAccepted}:{client:SupabaseClient;token:string;onAccepted:()=>void}){
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false)
 async function claim(){
  setBusy(true);setStatus('')
  try{const {data,error}=await client.rpc('redeem_recipient_invitation',{p_token:token})
   if(error){setStatus('No se pudo vincular. Asegúrate de que el correo de tu cuenta esté confirmado.');return}
   if(data==='ok'){onAccepted();return}
   setStatus(data==='locked'?'Demasiados intentos. Espera 15 minutos.':'El enlace no está disponible o ya venció.')
  }catch{setStatus('No se pudo vincular. Inténtalo nuevamente.')}
  finally{setBusy(false)}
 }
 return <section className="private-panel"><h2>Vincular invitación</h2><p>Usa el enlace privado con tu cuenta confirmada para acceder a Xodó.</p><button disabled={busy} onClick={()=>void claim()}>Vincular mi cuenta</button><p role="status">{status}</p></section>
}

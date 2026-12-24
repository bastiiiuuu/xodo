import {useState,type FormEvent} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'

export function PasswordSettings({client,onSaved}:{client:SupabaseClient;onSaved?:()=>void}){
 const [password,setPassword]=useState(''),[confirmation,setConfirmation]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState('')
 async function save(event:FormEvent){
  event.preventDefault();setStatus('')
  if(password.length<8||password!==confirmation){setStatus('Las contraseñas deben coincidir y tener al menos ocho caracteres.');return}
  setBusy(true)
  try{
   const {error}=await client.auth.updateUser({password})
   if(!error)onSaved?.()
   setStatus(error?'No se pudo cambiar la contraseña. Inténtalo nuevamente.':'Contraseña actualizada.')
  }catch{setStatus('No se pudo cambiar la contraseña. Comprueba tu conexión.')}
  finally{setPassword('');setConfirmation('');setBusy(false)}
 }
 return <form className="private-panel" onSubmit={e=>void save(e)}><h2>Cambiar contraseña</h2><label>Nueva contraseña<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></label><label>Repetir contraseña<input type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></label><button disabled={busy}>Guardar contraseña</button><p role="status">{status}</p></form>
}

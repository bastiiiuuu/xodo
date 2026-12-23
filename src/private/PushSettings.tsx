import {useEffect,useState} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
import {decodeVapidPublicKey} from './vapid'
const publicKey=import.meta.env.VITE_VAPID_PUBLIC_KEY as string|undefined
const pushBeta=import.meta.env.VITE_ENABLE_PUSH_BETA==='true'&&!!publicKey
export function PushSettings({client}:{client:SupabaseClient}){
 const [status,setStatus]=useState(''),[active,setActive]=useState(false),[busy,setBusy]=useState(false)
 const supported=typeof window!=='undefined'&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window
 useEffect(()=>{
  if(!pushBeta||!supported)return
  let live=true
  const check=async()=>{try{const reg=await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL);const sub=await reg?.pushManager.getSubscription();if(!sub)return;const result=await client.rpc('owns_push_subscription',{p_endpoint:sub.endpoint});if(live&&result.data===true)setActive(true)}catch{if(live)setStatus('No se pudo comprobar este dispositivo.')}}
  void check();return()=>{live=false}
 },[client,supported])
 async function enable(){
  if(!publicKey||!supported)return
  setBusy(true);setStatus('')
  try{
   const applicationServerKey=decodeVapidPublicKey(publicKey)
   // Ask only after an explicit tap; iOS also requires an installed Home Screen app.
   const permission=await Notification.requestPermission()
   if(permission!=='granted'){setStatus('No se concedió permiso en este dispositivo.');return}
   const registration=await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL)
   if(!registration){setStatus('Abre la aplicación instalada y vuelve a intentarlo.');return}
   let sub=await registration.pushManager.getSubscription();const created=!sub
   if(!sub)sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey})
   const json=sub.toJSON()
   if(!json.endpoint||!json.keys?.p256dh||!json.keys.auth){if(created)await sub.unsubscribe();throw new Error('invalid subscription')}
   const result=await client.rpc('register_push_subscription',{p_endpoint:json.endpoint,p_p256dh:json.keys.p256dh,p_auth:json.keys.auth})
   if(result.error){if(created)await sub.unsubscribe();throw result.error}
   setActive(true);setStatus('Dispositivo registrado para pruebas. La entrega aún no está activada.')
  }catch{setStatus('No se pudo registrar este dispositivo. Revisa los permisos y la configuración.')}
  finally{setBusy(false)}
 }
 async function disable(){
  setBusy(true);setStatus('')
  try{
   const reg=await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL),sub=await reg?.pushManager.getSubscription()
   if(!sub){setActive(false);setStatus('Este dispositivo no tiene una suscripción activa.');return}
   const result=await client.rpc('remove_push_subscription',{p_endpoint:sub.endpoint});if(result.error)throw result.error
   const removed=await sub.unsubscribe();setActive(false);setStatus(removed?'Dispositivo retirado.':'Retirado del servidor; revisa los permisos del navegador.')
  }catch{setStatus('No se pudo retirar el dispositivo. Inténtalo nuevamente.')}
  finally{setBusy(false)}
 }
 if(!pushBeta)return <p>Las notificaciones push todavía no están disponibles.</p>
 if(!supported)return <p>Este navegador no admite las funciones necesarias para notificaciones push.</p>
 return <div className="push-settings"><p>Push experimental. En iPhone requiere un sistema compatible y la aplicación añadida a la pantalla de inicio. El envío aún no está activado.</p><button disabled={busy} onClick={()=>void(active?disable():enable())}>{active?'Retirar este dispositivo':'Registrar este dispositivo'}</button><p role="status">{status}</p></div>
}

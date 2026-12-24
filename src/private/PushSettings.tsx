import {useEffect,useState} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
import {decodeVapidPublicKey} from './vapid'
const publicKey=import.meta.env.VITE_VAPID_PUBLIC_KEY as string|undefined
async function registrationForXodo(){
 const base=new URL(import.meta.env.BASE_URL,window.location.origin)
 const registration=await navigator.serviceWorker.getRegistration(base.href)
 if(registration?.scope!==base.href||registration.active?.scriptURL!==new URL('sw.js',base).href)return
 return registration
}
async function unsubscribe(sub:PushSubscription){
 try{return await sub.unsubscribe()}catch{return false}
}
const pushBeta=import.meta.env.VITE_ENABLE_PUSH_BETA==='true'&&!!publicKey
export function PushSettings({client}:{client:SupabaseClient}){
 const [status,setStatus]=useState(''),[active,setActive]=useState(false),[busy,setBusy]=useState(false)
 const [ready,setReady]=useState(false)
 const [checking,setChecking]=useState(true)
 const ios=/iPhone|iPod|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const needsInstall=ios&&!window.matchMedia('(display-mode: standalone)').matches&&!(navigator as Navigator & {standalone?:boolean}).standalone
 const supported=!needsInstall&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window
 useEffect(()=>{
  if(!pushBeta||!supported)return
  let live=true
  const check=async()=>{try{const reg=await registrationForXodo();if(!live||!reg)return;setReady(true);const sub=await reg.pushManager.getSubscription();if(!sub)return;const result=await client.rpc('owns_push_subscription',{p_endpoint:sub.endpoint});if(result.error)throw result.error;if(live)setActive(result.data===true)}catch{if(live)setStatus('No se pudo comprobar este dispositivo.')}finally{if(live)setChecking(false)}}
  void check();return()=>{live=false}
 },[client,supported])
 async function enable(){
  if(!publicKey||!supported||busy||checking||!ready)return
  let created:PushSubscription|undefined
  setBusy(true);setStatus('')
  try{
   const applicationServerKey=decodeVapidPublicKey(publicKey)
   // Ask only after an explicit tap; iOS also requires an installed Home Screen app.
   const permission=await Notification.requestPermission()
   if(permission!=='granted'){setStatus('No se concedió permiso en este dispositivo.');return}
   const registration=await registrationForXodo()
   if(!registration){setStatus('Abre la aplicación instalada y vuelve a intentarlo.');return}
   let sub=await registration.pushManager.getSubscription()
   if(!sub){
    try{
     sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey})
    }catch(error){
     const denied=error instanceof DOMException&&error.name==='NotAllowedError'
     setStatus(denied?'El navegador bloqueó la suscripción. Revisa el permiso de notificaciones de este sitio.':'El navegador no pudo crear la suscripción. Revisa la conexión y los ajustes de notificaciones push o prueba con otro navegador.')
     return
    }
    created=sub
   }
   const json=sub.toJSON()
   if(!json.endpoint||!json.keys?.p256dh||!json.keys.auth){throw new Error('invalid subscription')}
   const result=await client.rpc('register_push_subscription',{p_endpoint:json.endpoint,p_p256dh:json.keys.p256dh,p_auth:json.keys.auth})
   if(result.error){throw result.error}
   setActive(true);setStatus('Dispositivo registrado para pruebas. La entrega aún no está activada.')
  }catch{
   if(created&&!await unsubscribe(created)){
    setStatus('No se pudo completar el registro. Revisa los permisos de notificaciones del navegador antes de volver a intentarlo.')
   }else setStatus('No se pudo registrar este dispositivo. Revisa los permisos y la configuración.')
  }
  finally{setBusy(false)}
 }
 async function disable(){
  setBusy(true);setStatus('')
  try{
   const reg=await registrationForXodo(),sub=await reg?.pushManager.getSubscription()
   if(!sub){setActive(false);setStatus('Este dispositivo no tiene una suscripción activa.');return}
   const result=await client.rpc('remove_push_subscription',{p_endpoint:sub.endpoint});if(result.error)throw result.error
   setActive(false);const removed=await unsubscribe(sub);setStatus(removed?'Dispositivo retirado.':'Retirado del servidor. Revisa los permisos del navegador.')
  }catch{setStatus('No se pudo retirar el dispositivo. Inténtalo nuevamente.')}
  finally{setBusy(false)}
 }
 if(!pushBeta)return <p>Las notificaciones push todavía no están disponibles.</p>
 if(needsInstall)return <section className="push-settings" aria-label="Instalar Xodó para recibir avisos">
  <h3>Recibe avisos en tu iPhone o iPad</h3>
  <ol>
   <li>Abre Xodó en Safari y toca Compartir.</li>
   <li>Elige Agregar a inicio. Si aparece la opción de abrir como app web, actívala y confirma.</li>
   <li>Entra desde el nuevo icono, vuelve a Ajustes y toca Registrar este dispositivo.</li>
  </ol>
  <p>Los avisos son opcionales. Puedes seguir consultándolos dentro de Xodó.</p>
 </section>
 if(!supported)return <p>Este navegador no admite las funciones necesarias para notificaciones push.</p>
 if(!checking&&!ready)return <p role="status">El servicio de avisos de Xodó aún no está listo. Vuelve a abrir la aplicación para reintentar.</p>
 return <div className="push-settings"><p>Push experimental. En iPhone requiere un sistema compatible y la aplicación añadida a la pantalla de inicio. El envío aún no está activado.</p><button disabled={busy||checking} onClick={()=>void(active?disable():enable())}>{checking?'Comprobando dispositivo…':active?'Retirar este dispositivo':'Registrar este dispositivo'}</button><p role="status">{status}</p></div>
}

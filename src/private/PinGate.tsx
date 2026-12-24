import {useRef,useState,type FormEvent} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
import {Delete,LockKeyhole} from 'lucide-react'
export function PinGate({client,onUnlock,onExit}:{client:SupabaseClient;onUnlock:()=>void;onExit:()=>void}){
 const [digits,setDigits]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
 const sending=useRef(false)
 const panel=useRef<HTMLDivElement>(null)
 const [unlocked,setUnlocked]=useState(false)

 async function add(number:string){
  if(sending.current||digits.length>=4)return
  const value=digits+number;setDigits(value);setMessage('')
  if(value.length!==4)return
  sending.current=true;setBusy(true)
  try{
   const {data,error}=await client.rpc('verify_recipient_pin',{p_pin:value})
   if(error){setMessage('No se pudo verificar. Comprueba tu conexión e inténtalo de nuevo.')}
   else if(data==='ok'){
    setUnlocked(true)
    const node=panel.current
    if(node&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const reveal=node.animate([
      {transform:'scale(1)',opacity:1},
      {transform:'scale(.96)',opacity:1,offset:.27},
      {transform:'scale(1.14)',opacity:0}
     ],{duration:510,easing:'cubic-bezier(.5,0,.25,1)',fill:'forwards'})
     await reveal.finished.catch(()=>undefined)
    }
    if(node?.isConnected)onUnlock()
    return
   }
   else if(data==='locked')setMessage('Demasiados intentos. Espera 15 minutos y vuelve a intentarlo.')
   else if(data==='not_configured')setMessage('El acceso aún no está preparado. Contacta al administrador.')
   else {setMessage('Ese código no coincide. Inténtalo de nuevo.');if('vibrate' in navigator)navigator.vibrate(35)}
  }catch{setMessage('No se pudo verificar. Comprueba tu conexión e inténtalo de nuevo.')}
  finally{setDigits('');setBusy(false);sending.current=false}
 }
 return <main className="pin-screen" data-error={!!message} data-open={unlocked} tabIndex={-1} onKeyDown={e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||busy)return
   if(/^[0-9]$/.test(e.key)){e.preventDefault();void add(e.key)}
   if(e.key==="Backspace"){e.preventDefault();setDigits(v=>v.slice(0,-1))}
  }}><button className="pin-exit" disabled={unlocked} onClick={onExit}>Cerrar sesión</button><div className="pin-inner" ref={panel}><LockKeyhole size={25} aria-hidden="true"/><p className="eyebrow">UN PEQUEÑO SECRETO</p><h1>Para entrar,<br/><em>un recuerdo.</em></h1><p>Ingresa los cuatro números de nuestro código.</p><div className="pin-dots" role="img" aria-label={`${digits.length} de 4 dígitos ingresados`}>{[0,1,2,3].map(i=><span key={i} className={i<digits.length?'filled':''}/>)}</div><p className="pin-feedback" role="status" aria-live="polite">{unlocked?'Bienvenida, Damari':busy?'Comprobando…':message}</p><div className="pin-keypad" aria-label="Teclado numérico">{['1','2','3','4','5','6','7','8','9'].map(n=><button key={n} autoFocus={n==="1"} aria-disabled={busy} onClick={()=>void add(n)} aria-label={`Dígito ${n}`}>{n}</button>)}<span/><button aria-disabled={busy} onClick={()=>void add('0')} aria-label="Dígito 0">0</button><button disabled={busy||digits.length===0} onClick={()=>setDigits(v=>v.slice(0,-1))} aria-label="Borrar último dígito"><Delete size={21}/></button></div></div></main>
}
export function PinSetup({client}:{client:SupabaseClient}){
 const [pin,setPin]=useState(''),[confirmation,setConfirmation]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false)
 async function submit(event:FormEvent){
  event.preventDefault();setStatus('')
  if(!/^[0-9]{4}$/.test(pin)||pin!==confirmation){setStatus('Los códigos deben coincidir y tener cuatro números.');return}
  setBusy(true);try{const {error}=await client.rpc('set_recipient_pin',{p_pin:pin});setStatus(error?'No se pudo actualizar el código.':'Código actualizado.')}
  catch{setStatus('No se pudo actualizar el código.')}
  finally{setPin('');setConfirmation('');setBusy(false)}
 }
 return <form className="private-panel" onSubmit={e=>void submit(e)}><h2>Código de acceso</h2><p>Configura el código de cuatro números para la experiencia de entrada. La privacidad depende de la cuenta y las políticas del servidor.</p><label>Nuevo código<input type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} autoComplete="off" required value={pin} onChange={e=>setPin(e.target.value)}/></label><label>Repetir código<input type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} autoComplete="off" required value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></label><button className="primary" disabled={busy}>Guardar código</button><p role="status">{status}</p></form>
}

import {SecretEditor} from './SecretEditor'
import {AppointmentRow} from './AppointmentRow'
import type {Artwork} from './selectArtwork'
import {RecipientNav} from './RecipientNav'
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './client'
import { formatSantiago, santiagoToInstant } from './dates'
import { MediaManager } from './MediaManager'
import { CatalogEditor, type EditableCoupon } from './CatalogEditor'
import { usePrivateStory } from './usePrivateStory'
import { RecipientOverview } from './RecipientOverview'
import { RecipientCatalog, type CouponState } from './RecipientCatalog'
import { PinGate, PinSetup } from './PinGate'
import { InvitationAdmin, InvitationClaim } from './Invitation'
import { AppointmentCalendar } from './AppointmentCalendar'
import { ReminderSettings } from './ReminderSettings'
import { PushSettings } from './PushSettings'
import { PushQueueAdmin } from './PushQueueAdmin'
import { MusicAdmin } from './MusicAdmin'
import { MusicPlayer } from './MusicPlayer'
import { PasswordSettings } from './PasswordSettings'
import { Avatar } from './Avatar'
import { avatarDefaults } from './avatarDefaults'
import './private.css'
import './Polish.css'
const StoryIntro=lazy(()=>import('../intro/StoryIntro').then(module=>({default:module.StoryIntro})))

type Role = 'admin' | 'recipient'
type Coupon = EditableCoupon & {unlimited:boolean}
type Request = {id:string; coupon_id:number; status:string; scheduled_for:string; proposed_for:string|null; proposed_by:string|null}
type Notification = {id:string; request_id:string|null; kind:string; created_at:string; read_at:string|null}
const labels:Record<string,string>={requested:'Solicitado',confirmed:'Confirmado',rescheduled:'Cambio pendiente',cancelled:'Cancelado',completed:'Completado',request:'Nueva solicitud',confirmed_notice:'Cita confirmada',reschedule_proposed:'Nueva propuesta de fecha',reschedule_accepted:'Propuesta aceptada',reschedule_declined:'Propuesta rechazada',secret_unlocked:'Momento secreto desbloqueado',reminder_24h:'Recordatorio: falta un día',reminder_2h:'Recordatorio: faltan dos horas',album_photo:'Nueva fotografía de una experiencia'}

type PrivateProps={onClose:()=>void;invitationToken:string|null;onInvitationConsumed:()=>void}
const exitKey='xodo:signout-pending'
function pendingExit(){
 try{return localStorage.getItem(exitKey)==='1'}catch{return false}
}
export function PrivateApp(props:PrivateProps){
 const {onClose}=props
 const [exit,setExit]=useState<'open'|'pending'|'sending'>(()=>pendingExit()?'pending':'open')
 useEffect(()=>{
  function changed(event:StorageEvent){
   if(event.key!==exitKey)return
   if(event.newValue==='1')setExit('pending')
   else if(event.oldValue==='1')onClose()
  }
  window.addEventListener('storage',changed)
  return()=>window.removeEventListener('storage',changed)
 },[onClose])
 async function signOut(){
  setExit('sending')
  try{localStorage.setItem(exitKey,'1')}catch{/* Session storage may be disabled. */}
  try{
   const result=await supabase?.auth.signOut()
   if(!result||result.error){setExit('pending');return}
  }catch{setExit('pending');return}
  try{localStorage.removeItem(exitKey)}catch{/* Storage unavailable. */}
  props.onInvitationConsumed()
  onClose()
 }
 if(exit==='open')return <PrivateSession {...props} signOut={signOut}/>
 return <main className="private"><section className="private-inner">
  {exit==='sending'?<p role="status">Cerrando sesión…</p>:<>
   <h1>Cierre pendiente</h1>
   <p role="alert">El contenido está oculto. La sesión puede seguir activa. Comprueba tu conexión y vuelve a intentarlo antes de compartir el dispositivo.</p>
   <button className="primary" onClick={()=>void signOut()}>Reintentar cierre</button>
  </>}
 </section></main>
}
function PrivateSession({onClose,invitationToken,onInvitationConsumed,signOut}:PrivateProps & {signOut:()=>Promise<void>}){
 const [user,setUser]=useState<User|null>(null)
 const [role,setRole]=useState<Role|null>(null)
 const [pinUnlockedFor,setPinUnlockedFor]=useState<string|null>(null)
 const [busy,setBusy]=useState(true)
 const [error,setError]=useState('')
 const [email,setEmail]=useState('')
 const [password,setPassword]=useState('')
 const [coupons,setCoupons]=useState<Coupon[]>([])
 const [requests,setRequests]=useState<Request[]>([])
 const [notifications,setNotifications]=useState<Notification[]>([])
 const [progress,setProgress]=useState<number|null>(null)
 const [states,setStates]=useState<CouponState[]>([])
 const [selected,setSelected]=useState('')
 const [localDate,setLocalDate]=useState('')
 const [idempotencyKey,setIdempotencyKey]=useState(()=>crypto.randomUUID())

 const [message,setMessage]=useState('')
 const [musicVersion,setMusicVersion]=useState(0)
 const [albumRefresh,setAlbumRefresh]=useState(0)
 const [galleryFilter,setGalleryFilter]=useState('all')
 const [previewFor,setPreviewFor]=useState<string|null>(null)
 const [artwork,setArtwork]=useState<Artwork>({coupons:{}})
 const [portrait,setPortrait]=useState(false)
 const [avatar,setAvatar]=useState(avatarDefaults)
 const authRevision=useRef(0)
 const notificationRevision=useRef(0)
 const operationInFlight=useRef(false)
 const currentUser=useRef<string|null>(null)
 const client=supabase
 const pinOk=role==='admin'||(role==='recipient'&&!!user&&pinUnlockedFor===user.id)
 useEffect(()=>{
  if(role!=='recipient'||!pinOk)return
  let deadline:number|undefined
  let timer:number|undefined
  function lock(){
   window.clearTimeout(timer)
   setPinUnlockedFor(null)
   setArtwork({coupons:{}})
   setPortrait(false)
  }
  function visibility(){
   if(document.hidden){
    if(deadline!==undefined)return
    const delay=5*60*1000
    deadline=Date.now()+delay
    timer=window.setTimeout(lock,delay)
   }else if(deadline!==undefined){
    // El navegador puede suspender los temporizadores en segundo plano.
    window.clearTimeout(timer)
    if(Date.now()>=deadline)lock()
    deadline=undefined
   }
  }
  visibility()
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',lock)
  return()=>{
   window.clearTimeout(timer)
   document.removeEventListener('visibilitychange',visibility)
   window.removeEventListener('pagehide',lock)
  }
 },[role,pinOk])
 const story=usePrivateStory(client,pinOk?user?.id:undefined,pinOk?role:null)
 const load = useCallback(async()=>{
  if(!client) return
  const revision=authRevision.current
  const noticeRevision=++notificationRevision.current
  const [c,r,n,p,s]=await Promise.all([
   client.from('coupons').select('id,name,experience,category,notice_hours,revision,unlimited').order('id'),
   client.from('coupon_requests').select('id,coupon_id,status,scheduled_for,proposed_for,proposed_by').order('requested_at',{ascending:false}),
   client.from('notifications').select('id,kind,request_id,created_at,read_at').order('created_at',{ascending:false}).limit(100),
   role==='recipient'?client.rpc('get_experience_progress'):Promise.resolve({data:null,error:null}),
   role==='recipient'?client.rpc('get_coupon_states'):Promise.resolve({data:null,error:null}),
  ])
  const failure=c.error||r.error||n.error||p.error||s.error
  if(revision!==authRevision.current) return
  if(failure){setStates([]);setError('No se pudieron cargar los datos. Comprueba la configuración del proyecto y las migraciones.');return}
  setCoupons((c.data??[]) as Coupon[]);setRequests((r.data??[]) as Request[]);if(noticeRevision===notificationRevision.current)setNotifications((n.data??[]) as Notification[]);setProgress(typeof p.data==='number'?p.data:null);setStates((s.data??[]) as CouponState[])
  return (r.data??[]) as Request[]
 },[client,role])
 useEffect(()=>{
  if(!client)return
  let active=true
  const revisionRef=authRevision
  const sync=async()=>{
   const revision=++authRevision.current
   const {data,error:authError}=await client.auth.getUser()
   if(!active||revision!==authRevision.current)return
   const nextUser=authError?null:data.user
   if(currentUser.current!==nextUser?.id){setCoupons([]);setRequests([]);setNotifications([]);setProgress(null);setStates([]);setSelected('');setPinUnlockedFor(null);setRole(null);setAvatar(avatarDefaults);setArtwork({coupons:{}});setPortrait(false);setGalleryFilter('all');currentUser.current=nextUser?.id??null}
   if(!nextUser){setUser(null);setRole(null);setBusy(false);return}
   const {data:membership,error:roleError}=await client.from('user_roles').select('role').eq('user_id',nextUser.id).maybeSingle()
   if(!active||revision!==authRevision.current)return
   if(roleError||!membership||!['admin','recipient'].includes(membership.role)){setError(invitationToken?'':'La cuenta no tiene acceso a Xodó.');setRole(null);setPinUnlockedFor(null);setArtwork({coupons:{}});setPortrait(false);setUser(nextUser);setBusy(false);return}
   setUser(nextUser);setRole(membership.role as Role);setError('');setBusy(false)
  }
  void sync()
  const {data:listener}=client.auth.onAuthStateChange(()=>{queueMicrotask(()=>{if(active) void sync()})})
  return()=>{active=false;revisionRef.current++;listener.subscription.unsubscribe()}
 },[client,invitationToken])
 useEffect(()=>{let active=true;if(user&&role&&pinOk)queueMicrotask(()=>{if(active)void load()});return()=>{active=false}},[user,role,pinOk,load])
 useEffect(()=>{
  if(!client||!user||!role||!pinOk)return
  let active=true
  const noticeRef=notificationRevision
  const refreshNotices=async()=>{
   if(document.visibilityState!=='visible')return
   const revision=++notificationRevision.current,auth=authRevision.current
   try{
    const {data,error}=await client.from('notifications').select('id,kind,request_id,created_at,read_at').order('created_at',{ascending:false}).limit(100)
    if(active&&!error&&revision===notificationRevision.current&&auth===authRevision.current)setNotifications((data??[]) as Notification[])
   }catch{/* Keep the current list until the next refresh. */}
  }
  const timer=window.setInterval(()=>void refreshNotices(),60000)
  document.addEventListener('visibilitychange',refreshNotices)
  return()=>{active=false;noticeRef.current++;window.clearInterval(timer);document.removeEventListener('visibilitychange',refreshNotices)}
 },[client,user,role,pinOk])
 function showAlbum(id:number){
  setAlbumRefresh(value=>value+1)
  setGalleryFilter(String(id))
  requestAnimationFrame(()=>document.getElementById('album-filter')?.focus())
 }
 async function openNotice(notice:Notification){
  const latest=await load()
  const target=latest?.find(row=>row.id===notice.request_id)
  if(!target){setError('No se pudo abrir la cita. Actualiza los datos e inténtalo de nuevo.');return}
  if(notice.kind==='album_photo'){showAlbum(target.coupon_id);return}
  requestAnimationFrame(()=>{
   const row=document.getElementById('appointment-'+target.id)
   row?.focus({preventScroll:true})
   row?.scrollIntoView({block:'center',behavior:'instant'})
  })
 }
 async function signIn(event:FormEvent){
  event.preventDefault();if(!client)return;setBusy(true);setError('')
  try{
   const {error:failure}=await client.auth.signInWithPassword({email:email.trim(),password})
   setPassword('');if(failure){setError('No pudimos iniciar sesión. Revisa tus datos e inténtalo de nuevo.');setBusy(false)}
  }catch{setPassword('');setError('No pudimos iniciar sesión. Comprueba tu conexión e inténtalo de nuevo.');setBusy(false)}
 }
 async function perform(name:string,args:Record<string,unknown>,success:string){
  if(!client||operationInFlight.current)return false
  operationInFlight.current=true;setError('');setMessage('');setBusy(true)
  try{
   const {error:failure}=await client.rpc(name,args)
   if(failure){setError('No pudimos confirmar la operación. Actualiza las citas o reintenta sin cambiar los datos.');return false}
   setMessage(success);await load();return true
  }catch{setError('No pudimos confirmar la operación. Actualiza las citas o reintenta sin cambiar los datos.');return false}
  finally{operationInFlight.current=false;setBusy(false)}
 }
 async function submitRequest(event:FormEvent){
  event.preventDefault();let date:string
  try{date=santiagoToInstant(localDate)}catch{setError('Elige una fecha y hora válidas en Santiago.');return}
  if(await perform('request_coupon',{p_coupon_id:Number(selected),p_scheduled_for:date,p_idempotency_key:idempotencyKey},'Solicitud enviada.')){setIdempotencyKey(crypto.randomUUID());setLocalDate('')}
 }

 if(!client)return <main className="private"><p>Acceso privado no configurado.</p><button onClick={onClose}>Volver</button></main>
 if(user&&role==='recipient'&&!pinOk)return <PinGate key={user.id} client={client} onUnlock={()=>setPinUnlockedFor(user.id)} onExit={()=>void signOut()}/>
 const musicPlayer=user&&role&&pinOk?<MusicPlayer key={user.id} client={client} enabled version={musicVersion}/>:null
 if(user&&(role==='recipient'||role==='admin')&&story.state.owner===user.id&&story.state.phase==='open')return <><Suspense fallback={<main className="intro-opening"><p role="status">Preparando nuestra historia…</p></main>}><StoryIntro photos={story.state.photos} onFinish={()=>void story.finish()}/></Suspense>{musicPlayer}</>
 return <><main className="private"><header className="private-header"><span className="wordmark">xodó<span>✦</span></span><button className="secondary" onClick={()=>void signOut()}>Salir</button></header>
 {role==='recipient'&&<RecipientNav unread={notifications.filter(n=>!n.read_at).length}/>}
 <div className="private-inner">
 <p className="eyebrow">XODÓ · SOLO PARA NOSOTROS</p>{role!=='recipient'&&<h1>{role==='admin'?'Panel de administración':'Nuestros momentos'}<span className="pink">.</span></h1>}

 {error&&<p className="private-alert" role="alert">{error}</p>}{message&&<p className="private-message" role="status">{message}</p>}
 {!user&&!busy&&<form className="private-panel login-form" onSubmit={e=>void signIn(e)}><h2>Iniciar sesión</h2><label>Correo electrónico<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary" type="submit">Entrar</button><p>Si es tu primera vez, abre el enlace privado de tu invitación.</p></form>}
 {busy&&<p role="status">Un momento…</p>}
 {user&&!role&&!busy&&<button className="secondary" onClick={()=>void signOut()}>Cerrar sesión</button>}
 {user&&!role&&!busy&&invitationToken&&<InvitationClaim key={user.id} client={client} token={invitationToken} onAccepted={()=>{setError('');setRole('recipient');onInvitationConsumed()}}/>}
 {user&&role&&<><div className="private-toolbar"><span>{role==='admin'?'Administrador':'Destinataria'}</span><button className="secondary" onClick={()=>void load()}>Actualizar</button></div>
 {role==='admin'&&<section className="private-panel">
 <h2>Vista previa de Damari</h2>
 <p>La historia carga las fotos de Introducción cada vez que la abres. Puedes verla sin usar la invitación.</p>
 <div style={{display:'flex',flexWrap:'wrap',gap:12,marginTop:16}}>
 <button className="primary" disabled={story.state.owner!==user.id||story.state.phase!=='ready'} onClick={()=>void story.open()}>{story.state.phase==='opening'?'Preparando…':'Ver la introducción'}</button>
 <button className="secondary" aria-expanded={previewFor===user.id} onClick={()=>setPreviewFor(previewFor===user.id?null:user.id)}>{previewFor===user.id?'Ocultar vista previa':'Ver inicio y cupones'}</button>
 </div>
 {story.state.error&&<p role="alert">{story.state.error}</p>}
 </section>}
 {role==='admin'&&previewFor===user.id&&<>
 <RecipientOverview preview client={client} count={progress??0} coupons={coupons} requests={requests} avatar={avatar} portrait={artwork.avatar}/>
 <RecipientCatalog artwork={artwork.coupons} coupons={coupons} states={[]} onChoose={()=>{}} onMemories={showAlbum} preview/>
 <button className="secondary" onClick={()=>{setPreviewFor(null);window.scrollTo({top:0})}}>Volver al panel</button>
 </>}
 {role==='recipient'&&<RecipientOverview client={client} count={progress} coupons={coupons} requests={requests} avatar={avatar} portrait={portrait?artwork.avatar:undefined}/>}
 {role==='recipient'&&<RecipientCatalog artwork={artwork.coupons} onMemories={showAlbum} coupons={coupons} states={states} onChoose={coupon=>{if(selected!==String(coupon.id))setIdempotencyKey(crypto.randomUUID());setSelected(String(coupon.id));window.setTimeout(()=>{document.getElementById('solicitar')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});document.getElementById('fecha-solicitud')?.focus({preventScroll:true})},0)}}/>}
 {role==='recipient'&&<section className="private-panel"><h2>Nuestra historia</h2><p>Vuelve a recorrer nuestros recuerdos cuando quieras.</p><button disabled={story.state.owner!==user.id||story.state.phase==='checking'||story.state.phase==='opening'} onClick={()=>void story.open()}>Ver nuestra historia</button>{story.state.owner===user.id&&story.state.error&&<p role="alert">{story.state.error}</p>}</section>}
 {role==='recipient'&&<form id="solicitar" className="private-panel" onSubmit={e=>void submitRequest(e)}><h2>Solicitar un momento</h2><label>Experiencia<select value={selected} onChange={e=>{setSelected(e.target.value);setIdempotencyKey(crypto.randomUUID())}}><option value="">Selecciona una experiencia</option>{coupons.map(c=><option key={c.id} value={c.id} disabled={states.find(s=>s.coupon_id===c.id)?.state!=='available'}>{String(c.id).padStart(3,'0')} · {c.name}</option>)}</select></label><label>Fecha y hora en Santiago<input id="fecha-solicitud" type="datetime-local" required value={localDate} onChange={e=>{setLocalDate(e.target.value);setIdempotencyKey(crypto.randomUUID())}}/></label><p>La disponibilidad y anticipación se validan en el servidor.</p><button className="primary" disabled={busy||states.find(s=>s.coupon_id===Number(selected))?.state!=='available'}>Enviar solicitud</button></form>}
 <AppointmentCalendar requests={requests} coupons={coupons}/>
 <section id="citas" className="private-panel">
  <h2>Solicitudes y citas</h2>
  {requests.length===0&&<p>No hay solicitudes todavía.</p>}
  {requests.map(r=><AppointmentRow key={r.id} request={r} userId={user.id} admin={role==='admin'} busy={busy}
   name={coupons.find(c=>c.id===r.coupon_id)?.name??'Momento '+r.coupon_id}
   statusLabel={labels[r.status]??r.status}
   onAction={(id,kind,date)=>perform('update_coupon_request',{p_request_id:id,p_action:kind,p_scheduled_for:date},'Cambio guardado.')}/>)}
 </section>
 <section id="avisos" className="private-panel"><h2>Notificaciones</h2>{notifications.length===0&&<p>Aún no hay novedades.</p>}{notifications.map(n=><div className="notice-row" key={n.id}><span>{labels[n.kind]??n.kind} · {formatSantiago(n.created_at)} {n.read_at?'':'· Nueva'}</span>{n.request_id&&n.kind!=='secret_unlocked'&&<button className="secondary" onClick={()=>void openNotice(n)}>{n.kind==='album_photo'?'Ver álbum':'Ver cita'}</button>}{!n.read_at&&<button onClick={()=>void perform('mark_notification_read',{p_notification_id:n.id},'Notificación leída.')}>Marcar leída</button>}</div>)}<ReminderSettings client={client}/><PushSettings client={client}/></section>
 <MediaManager key={user.id} albumRefresh={albumRefresh} onArtwork={setArtwork} galleryFilter={galleryFilter} setGalleryFilter={setGalleryFilter} client={client} role={role} userId={user.id} coupons={coupons}/>
 {role==='recipient'&&<div id="ajustes">
  {artwork.avatar&&<label className="portrait-choice"><input type="checkbox" checked={portrait} onChange={e=>setPortrait(e.target.checked)}/>Usar mi retrato privado en el inicio durante esta sesión</label>}
  <Avatar client={client} onSaved={setAvatar}/></div>}
 <PasswordSettings client={client}/>
 {role==='admin'&&<CatalogEditor client={client} coupons={coupons} onSaved={async()=>{await load()}}/>}
 {role==='admin'&&<PushQueueAdmin client={client}/>}
 {role==='admin'&&<MusicAdmin client={client} onChanged={()=>setMusicVersion(value=>value+1)}/>}
 {role==='admin'&&<PinSetup client={client}/>}
 {role==='admin'&&<InvitationAdmin client={client}/>}
 {role==='admin'&&<SecretEditor key={'reward-'+user.id} client={client}/>}</>}
 </div></main>{musicPlayer}</>
}

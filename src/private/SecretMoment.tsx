import {useCallback,useEffect,useRef,useState} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
type Progress={discovered:boolean;completed:number;unlocked:boolean}
export function SecretMoment({client,count}:{client:SupabaseClient;count:number|null}){
 const [progress,setProgress]=useState<Progress|null>(null),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[content,setContent]=useState<string|null>(null)
 const revision=useRef(0)
 const refresh=useCallback(async(signal?:AbortSignal)=>{
  const query=client.rpc('secret_progress')
  const result=await (signal?query.abortSignal(signal):query)
  if(result.error||!Array.isArray(result.data)||!result.data[0])throw new Error('unavailable')
  const state=result.data[0] as Progress
  if(state.unlocked&&(!state.discovered||state.completed!==30))throw new Error('inconsistent progress')
  return state
 },[client])
 useEffect(()=>{
  const revisionRef=revision
  const epoch=++revisionRef.current
  queueMicrotask(()=>{void refresh().then(value=>{if(epoch===revision.current)setProgress(value)}).catch(()=>{})})
  return()=>{revisionRef.current++}
 },[refresh,count])
 const request=useRef<AbortController|null>(null)
 useEffect(()=>()=>request.current?.abort(),[])
 function close(){
  request.current?.abort()
  request.current=null
  setOpen(false);setContent(null);setError('');setBusy(false)
 }
 async function discover(){
  if(request.current)return
  revision.current++
  const controller=new AbortController()
  request.current=controller
  const {signal}=controller
  setOpen(true);setBusy(true);setError('');setContent(null)
  try{
   if(!progress?.discovered){
    const result=await client.rpc('discover_secret').abortSignal(signal)
    if(result.error)throw result.error
   }
   if(signal.aborted)return
   const current=await refresh(signal)
   if(signal.aborted)return
   setProgress(current)
   if(current.discovered&&current.completed===30&&current.unlocked){
    const result=await client.rpc('read_secret_reward').abortSignal(signal)
    if(signal.aborted)return
    if(result.error)throw result.error
    setContent(typeof result.data==='string'?result.data:null)
   }
  }catch{if(!signal.aborted)setError('No se pudo abrir este momento. Inténtalo nuevamente.')}
  finally{if(!signal.aborted){request.current=null;setBusy(false)}}
 }
 return <><button className="secret-star" aria-label="Una pequeña estrella" title="Una pequeña estrella" aria-busy={busy} onClick={()=>void discover()}>✦</button>{open&&<SecretDialog progress={progress} content={content} error={error} busy={busy} onClose={close}/>}</>
}
function SecretDialog({progress,content,error,busy,onClose}:{progress:Progress|null;content:string|null;error:string;busy:boolean;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const node=dialog.current;if(node&&!node.open)node.showModal()},[])
 return <dialog ref={dialog} onClose={onClose} data-unlocked={!!progress?.unlocked&&!error&&!busy} className="private-coupon-dialog secret-dialog" aria-labelledby="secret-title"><button className="coupon-close" aria-label="Cerrar" onClick={()=>dialog.current?.close()}>×</button><p className="eyebrow">Nº 031 · {progress?.unlocked?'PARA TI':'UN MOMENTO PARA EL FUTURO'}</p><div className="secret-gold" aria-hidden="true">✦</div><h2 id="secret-title">El último de muchos primeros<span className="secret-gold">.</span></h2>{error?<p role="alert">{error}</p>:busy?<p role="status">Preparando este momento…</p>:progress?.unlocked?<><p>Hemos llegado hasta aquí, juntos.</p><div className="secret-content">{content??'Este momento todavía se está preparando.'}</div>{content&&<button className="secret-finish" onClick={()=>dialog.current?.close()}>Volver a nuestros momentos</button>}</>:<><p>Encontraste algo que todavía no pertenece al presente. Primero debemos vivir todos los momentos que nos prometimos.</p><p>{progress?.completed??0} de 30 momentos compartidos</p><progress max={30} value={progress?.completed??0} aria-label={`${progress?.completed??0} de 30 momentos compartidos`}/></>}</dialog>
}

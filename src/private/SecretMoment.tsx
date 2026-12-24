import {useCallback,useEffect,useRef,useState} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
type Progress={discovered:boolean;completed:number;unlocked:boolean}
export function SecretMoment({client,count}:{client:SupabaseClient;count:number|null}){
 const [progress,setProgress]=useState<Progress|null>(null),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[content,setContent]=useState<string|null>(null)
 const revision=useRef(0)
 const refresh=useCallback(async()=>{
  const result=await client.rpc('secret_progress')
  if(result.error||!Array.isArray(result.data)||!result.data[0])throw new Error('unavailable')
  return result.data[0] as Progress
 },[client])
 useEffect(()=>{
  const revisionRef=revision
  const epoch=++revisionRef.current
  queueMicrotask(()=>{void refresh().then(value=>{if(epoch===revision.current)setProgress(value)}).catch(()=>{})})
  return()=>{revisionRef.current++}
 },[refresh,count])
 async function discover(){
  revision.current++
  setBusy(true);setError('');setContent(null)
  try{
   if(!progress?.discovered){const result=await client.rpc('discover_secret');if(result.error)throw result.error}
   const current=await refresh();setProgress(current);setOpen(true)
   if(current.unlocked){const result=await client.rpc('read_secret_reward');if(result.error)throw result.error;setContent(typeof result.data==='string'?result.data:null)}
  }catch{setError('No se pudo abrir este momento. Inténtalo nuevamente.');setOpen(true)}
  finally{setBusy(false)}
 }
 return <><button className="secret-star" aria-label="Una pequeña estrella" title="Una pequeña estrella" disabled={busy} onClick={()=>void discover()}>✦</button>{open&&<SecretDialog progress={progress} content={content} error={error} busy={busy} onClose={()=>{setOpen(false);setContent(null);setError('')}}/>}</>
}
function SecretDialog({progress,content,error,busy,onClose}:{progress:Progress|null;content:string|null;error:string;busy:boolean;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const node=dialog.current;if(node&&!node.open)node.showModal()},[])
 return <dialog ref={dialog} onClose={onClose} data-unlocked={!!progress?.unlocked&&!error&&!busy} className="private-coupon-dialog secret-dialog" aria-labelledby="secret-title"><button className="coupon-close" aria-label="Cerrar" onClick={()=>dialog.current?.close()}>×</button><p className="eyebrow">Nº 031 · {progress?.unlocked?'PARA TI':'UN MOMENTO PARA EL FUTURO'}</p><div className="secret-gold" aria-hidden="true">✦</div><h2 id="secret-title">El último de muchos primeros<span className="secret-gold">.</span></h2>{error?<p role="alert">{error}</p>:busy?<p role="status">Preparando este momento…</p>:progress?.unlocked?<><p>Hemos llegado hasta aquí, juntos.</p><div className="secret-content">{content??'Este momento todavía se está preparando.'}</div></>:<><p>Encontraste algo que todavía no pertenece al presente. Primero debemos vivir todos los momentos que nos prometimos.</p><p>{progress?.completed??0} de 30 momentos compartidos</p><progress max={30} value={progress?.completed??0} aria-label={`${progress?.completed??0} de 30 momentos compartidos`}/></>}</dialog>
}

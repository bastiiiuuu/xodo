import {useCallback,useEffect,useState} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
import {formatSantiago} from './dates'
type Job={id:string;status:string;attempts:number;last_error_code:string|null;subscription_id:string|null;updated_at:string}
export function PushQueueAdmin({client}:{client:SupabaseClient}){
 const [jobs,setJobs]=useState<Job[]>([]),[status,setStatus]=useState(''),[busy,setBusy]=useState(false)
 const refresh=useCallback(async()=>{const {data,error}=await client.from('push_delivery_jobs').select('id,status,attempts,last_error_code,subscription_id,updated_at').eq('status','failed').order('updated_at',{ascending:false}).limit(100);if(error){setStatus('No se pudieron consultar los envíos.');return}setJobs((data??[]) as Job[])},[client])
 useEffect(()=>{let live=true;queueMicrotask(()=>{if(live)void refresh()});return()=>{live=false}},[refresh])
 async function retry(id:string){setBusy(true);setStatus('');try{const result=await client.rpc('retry_failed_push_job',{p_job_id:id});if(result.error)setStatus('No se pudo reprogramar el envío.');else{setStatus('Envío reprogramado. Requiere un emisor activo.');await refresh()}}catch{setStatus('No se pudo reprogramar el envío.')}finally{setBusy(false)}}
 return <section className="private-panel"><h2>Envíos push fallidos</h2><p>La entrega externa todavía no está activada. No se muestran direcciones ni claves de suscripción.</p><button disabled={busy} onClick={()=>void refresh()}>Actualizar envíos</button><p role="status">{status}</p>{jobs.length===0?<p>No hay fallos registrados.</p>:jobs.map(job=><article className="request-row" key={job.id}><strong>{job.last_error_code??'OTHER'}</strong><p>{job.attempts} intentos · {formatSantiago(job.updated_at)}</p>{job.subscription_id?<button disabled={busy} onClick={()=>void retry(job.id)}>Reintentar envío</button>:<p>La suscripción ya no existe.</p>}</article>)}</section>
}

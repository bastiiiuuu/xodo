import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
type Track={id:string;object_path:string;title:string;state:'pending'|'ready';active:boolean;mime_type:string}
async function readableAudio(file:File){
 const url=URL.createObjectURL(file)
 const probe=document.createElement('video')
 try{
  return await new Promise<boolean>(resolve=>{
   const finish=(ok:boolean)=>{clearTimeout(timer);resolve(ok)}
   const timer=window.setTimeout(()=>finish(false),10000)
   probe.preload='metadata'
   probe.muted=true
   probe.onerror=()=>finish(false)
   probe.onloadedmetadata=()=>finish(probe.videoWidth===0&&Number.isFinite(probe.duration)&&probe.duration>0)
   probe.src=url
   probe.load()
  })
 }finally{
  probe.onerror=null
  probe.onloadedmetadata=null
  probe.removeAttribute('src')
  probe.load()
  URL.revokeObjectURL(url)
 }
}

export function MusicAdmin({client,onChanged}:{client:SupabaseClient;onChanged:()=>void}){
 const [tracks,setTracks]=useState<Track[]>([]),[title,setTitle]=useState(''),[file,setFile]=useState<File|null>(null),[permitted,setPermitted]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState('')
 const fileInput=useRef<HTMLInputElement>(null)
 const load=useCallback(async()=>{const {data,error}=await client.from('music_tracks').select('id,object_path,title,state,active,mime_type').order('created_at',{ascending:false});if(error)setStatus('No se pudo consultar la música.');else setTracks((data??[]) as Track[])},[client])
 useEffect(()=>{let live=true;queueMicrotask(()=>{if(live)void load()});return()=>{live=false}},[load])
 async function activate(track:Track){setBusy(true);setStatus('');try{const {error}=await client.rpc('activate_music',{p_track_id:track.id});if(error)setStatus('No se pudo activar. Comprueba la carga e inténtalo de nuevo.');else{setStatus('Pista activada.');await load();onChanged()}}catch{setStatus('No se pudo activar la pista.')}finally{setBusy(false)}}
 async function upload(event:FormEvent){
  event.preventDefault();setStatus('')
  if(!file||!permitted||!title.trim())return
  const mime=file.type==='audio/x-m4a'?'audio/mp4':file.type
  if(!['audio/mpeg','audio/mp4','audio/ogg'].includes(mime)||file.size<1||file.size>15728640){setStatus('Selecciona un MP3, M4A o OGG de hasta 15 MB.');return}
  setBusy(true)
  try{
   if(!await readableAudio(file)){setStatus('Este navegador no pudo leer la pista de audio. Revisa el archivo y el formato.');return}
   const reservation=await client.rpc('reserve_music',{p_title:title.trim(),p_mime:mime,p_size:file.size})
   if(reservation.error||!reservation.data)throw new Error('reserve')
   const track=reservation.data as Track
   const result=await client.storage.from('xodo-audio').upload(track.object_path,file,{contentType:mime,upsert:false,cacheControl:'60'})
   if(result.error)throw new Error('upload')
   const publish=await client.rpc('activate_music',{p_track_id:track.id});if(publish.error)throw new Error('publish')
   setTitle('');setFile(null);if(fileInput.current)fileInput.current.value='';setPermitted(false);setStatus('Pista cargada y activada.');await load();onChanged()
  }catch{setStatus('No se completó la carga. Revisa las pistas pendientes o inténtalo de nuevo.');await load()}
  finally{setBusy(false)}
 }
 async function remove(track:Track){
  if(!window.confirm('¿Eliminar esta pista privada?'))return
  setBusy(true);setStatus('')
  try{const result=await client.storage.from('xodo-audio').remove([track.object_path]);if(result.error)throw result.error
   const removed=await client.rpc('forget_music',{p_track_id:track.id});if(removed.error)throw removed.error
   setStatus('Pista eliminada.');await load();onChanged()
  }catch{setStatus('No se pudo eliminar por completo. Actualiza y vuelve a intentarlo.')}finally{setBusy(false)}
 }
 return <section className="private-panel"><h2>Música privada</h2><p>Sube una pista propia o con permiso. MP3, M4A u OGG, hasta 15 MB. El sonido empieza solo si se pulsa reproducir.</p><form onSubmit={e=>void upload(e)}><label>Nombre de la pista<input value={title} maxLength={120} required onChange={e=>setTitle(e.target.value)}/></label><label>Archivo de audio<input ref={fileInput} type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/ogg" required onChange={e=>setFile(e.target.files?.[0]??null)}/></label><label className="music-permission"><input type="checkbox" checked={permitted} required onChange={e=>setPermitted(e.target.checked)}/> Tengo permiso para usar esta pista</label><button className="primary" disabled={busy}>Subir y activar</button></form><p role="status">{status}</p><button disabled={busy} onClick={()=>void load()}>Actualizar pistas</button>{tracks.map(track=><article className="request-row" key={track.id}><strong>{track.title}</strong><p>{track.active?'Activa':track.state==='pending'?'Carga pendiente':'Guardada'}</p>{!track.active&&<button disabled={busy} onClick={()=>void activate(track)}>{track.state==='pending'?'Reintentar activación':'Activar'}</button>}<button disabled={busy} onClick={()=>void remove(track)}>Eliminar</button></article>)}</section>
}

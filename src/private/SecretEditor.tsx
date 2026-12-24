import {useRef,useState,type FormEvent} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'

export function SecretEditor({client}:{client:SupabaseClient}){
 const [text,setText]=useState<string|null>(null)
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 const field=useRef<HTMLTextAreaElement>(null)
 async function open(){
  setBusy(true);setMessage('')
  try{
   const {data,error}=await client.rpc('read_secret_reward')
   if(error||(data!==null&&typeof data!=='string'))throw Error()
   setText(data??'')
   requestAnimationFrame(()=>field.current?.focus())
  }catch{setMessage('No pudimos consultar el regalo. Inténtalo de nuevo.')}
  finally{setBusy(false)}
 }
 async function save(event:FormEvent){
  event.preventDefault()
  if(!text?.trim()||busy)return
  setBusy(true);setMessage('')
  try{
   const {error}=await client.rpc('set_secret_reward',{p_content:text})
   if(error)throw error
   setText(null);setMessage('Contenido guardado de forma privada.')
  }catch{setMessage('No pudimos confirmar el guardado. El texto sigue disponible para reintentar.')}
  finally{setBusy(false)}
 }
 return <section className="private-panel"><h2>Momento secreto</h2>
  <p>031 · El último de muchos primeros</p>
  {text===null?<button disabled={busy} onClick={()=>void open()}>{busy?'Consultando…':'Abrir editor privado'}</button>:
   <form onSubmit={e=>void save(e)}>
    <label>Contenido final privado<textarea ref={field} maxLength={12000} autoComplete="off" required disabled={busy} value={text} onChange={e=>setText(e.target.value)}/></label>
    <div className="action-list">
     <button className="primary" disabled={busy||!text.trim()}>Guardar contenido</button>
     <button type="button" disabled={busy} onClick={()=>{setText(null);setMessage('')}}>Cerrar sin guardar</button>
    </div>
   </form>}
  <p role="status">{message}</p>
 </section>
}

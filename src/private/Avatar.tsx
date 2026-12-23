import {useEffect,useState} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
type Settings={avatar_style:'shark'|'cat';avatar_background:'lilac'|'rose'|'night';avatar_festive:boolean}
const defaults:Settings={avatar_style:'shark',avatar_background:'lilac',avatar_festive:false}
export function Avatar({client}:{client:SupabaseClient}){
 const [settings,setSettings]=useState(defaults),[busy,setBusy]=useState(false),[status,setStatus]=useState('')
 useEffect(()=>{
  let active=true
  void Promise.resolve(client.rpc('get_avatar_preferences')).then(({data,error})=>{
   if(active&&!error&&data?.[0])setSettings(data[0] as Settings)
   else if(active)setStatus('No se pudo cargar la personalización.')
  }).catch(()=>{if(active)setStatus('No se pudo cargar la personalización.')})
  return()=>{active=false}
 },[client])
 async function save(){
  setBusy(true);setStatus('')
  try{
   const {error}=await client.rpc('set_avatar_preferences',{p_style:settings.avatar_style,p_background:settings.avatar_background,p_festive:settings.avatar_festive})
   setStatus(error?'No se pudo guardar la personalización.':'Personalización guardada.')
  }catch{setStatus('No se pudo guardar la personalización.')}
  finally{setBusy(false)}
 }
 const background={lilac:'#9d63e9',rose:'#f49ac2',night:'#241435'}[settings.avatar_background]
 return <section className="private-panel avatar-settings"><h2>Tu pequeño compañero</h2><p>Elige una ilustración original para acompañarte.</p>
 <svg className="avatar-art" viewBox="0 0 120 120" role="img" aria-label={settings.avatar_style==='shark'?'Compañero con traje de tiburón':'Compañero gatito'}>
  <circle cx="60" cy="60" r="57" fill={background}/>
  {settings.avatar_style==='shark'?<><path d="M24 55 Q23 19 60 17 Q97 19 96 55 L103 84 Q60 108 17 84Z" fill="#647ea2"/><path d="M40 24 L54 5 L58 20Z" fill="#526b92"/><path d="M30 50 Q60 23 90 50 L84 85 Q60 98 36 85Z" fill="#dce7f4"/><path d="M30 52 L37 59 L43 51 L49 58 L55 50 L61 58 L67 50 L73 58 L80 51 L87 59 L91 52" fill="none" stroke="#fff" strokeWidth="3"/></>:<><path d="M27 52 L31 24 L48 35 Q60 29 72 35 L90 24 L93 52 Q100 88 60 94 Q20 88 27 52Z" fill="#f9f1f5"/><path d="M35 34 L35 44 L43 38 M77 38 L85 44 L85 34" fill="#e9aec9"/></>}
  <circle cx="48" cy="66" r="3" fill="#241435"/><circle cx="72" cy="66" r="3" fill="#241435"/><path d="M56 74 Q60 78 64 74" fill="none" stroke="#241435" strokeWidth="2" strokeLinecap="round"/>
  {settings.avatar_festive&&<><path d="M39 27 Q50 1 73 8 L84 28Z" fill="#ac3956"/><path d="M38 28 Q60 21 84 29" stroke="#fff4ed" strokeWidth="7" strokeLinecap="round"/><circle cx="73" cy="8" r="5" fill="#fff4ed"/></>}
 </svg>
 <label>Compañero<select value={settings.avatar_style} onChange={e=>setSettings({...settings,avatar_style:e.target.value as Settings['avatar_style']})}><option value="shark">Traje de tiburón</option><option value="cat">Gatito</option></select></label>
 <label>Color de fondo<select value={settings.avatar_background} onChange={e=>setSettings({...settings,avatar_background:e.target.value as Settings['avatar_background']})}><option value="lilac">Lila</option><option value="rose">Rosado</option><option value="night">Noche</option></select></label>
 <label><input type="checkbox" checked={settings.avatar_festive} onChange={e=>setSettings({...settings,avatar_festive:e.target.checked})}/> Gorro navideño</label>
 <button disabled={busy} onClick={()=>void save()}>Guardar personalización</button><p role="status">{status}</p></section>
}

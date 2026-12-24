import {useEffect,useState} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
export function ReminderSettings({client}:{client:SupabaseClient}){
 const [enabled,setEnabled]=useState<boolean|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
 useEffect(()=>{let live=true;const load=async()=>{try{const {data,error}=await client.rpc('get_reminder_preference');if(live){if(error)setMessage('No se pudo cargar la preferencia.');else setEnabled(data===true)}}catch{if(live)setMessage('No se pudo cargar la preferencia.')}};void load();return()=>{live=false}},[client])
 async function change(value:boolean){const previous=enabled;setEnabled(value);setBusy(true);setMessage('');try{const {error}=await client.rpc('set_reminder_preference',{p_enabled:value});if(error){setEnabled(previous);setMessage('No se pudo guardar la preferencia.')}else setMessage('Preferencia guardada.')}catch{setEnabled(previous);setMessage('No se pudo guardar la preferencia.')}finally{setBusy(false)}}
 return <div className="reminder-preference"><label><input type="checkbox" checked={enabled===true} disabled={enabled===null||busy} onChange={event=>void change(event.target.checked)}/> Recordatorios internos de citas</label><p>Te avisaremos aquí cuando falten 24 horas y 2 horas para una cita confirmada.</p><p role="status">{message}</p></div>
}

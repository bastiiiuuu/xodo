import {useEffect,useRef,useState} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
import {Music2,Pause,Play,Volume2,VolumeX} from 'lucide-react'
type Track={id:string;title:string;object_path:string}
export function MusicPlayer({client,enabled,version}:{client:SupabaseClient;enabled:boolean;version:number}){
 const [expanded,setExpanded]=useState(false)
 const [track,setTrack]=useState<Track|null>(null),[url,setUrl]=useState(''),[volume,setVolume]=useState(.5),[muted,setMuted]=useState(false),[playing,setPlaying]=useState(false),[message,setMessage]=useState('')
 const audio=useRef<HTMLAudioElement>(null),frame=useRef<number|undefined>(undefined),saveTimer=useRef<number|undefined>(undefined),urlTime=useRef(0)
 useEffect(()=>{
  if(!enabled)return
  let live=true
  const load=async()=>{
   try{
    const [t,p]=await Promise.all([client.from('music_tracks').select('id,title,object_path').eq('active',true).eq('state','ready').maybeSingle(),client.rpc('get_audio_settings')])
    if(!live)return
    if(p.data?.[0]){const v=Number(p.data[0].volume);if(Number.isFinite(v)&&v>=0&&v<=1)setVolume(v);setMuted(p.data[0].muted===true)}
    if(t.error||!t.data){setTrack(null);setUrl('');return}
    const selected=t.data as Track,signed=await client.storage.from('xodo-audio').createSignedUrl(selected.object_path,600)
    if(!live)return
    if(signed.error||!signed.data?.signedUrl){setTrack(null);setUrl('');return}
    setTrack(selected);setUrl(signed.data.signedUrl);urlTime.current=Date.now()
   }catch{if(live){setTrack(null);setUrl('')}}
  }
  void load();return()=>{live=false;window.clearTimeout(saveTimer.current);if(frame.current!==undefined)cancelAnimationFrame(frame.current)}
 },[client,enabled,version])
 function save(v:number,m:boolean){window.clearTimeout(saveTimer.current);saveTimer.current=window.setTimeout(()=>{void Promise.resolve(client.rpc('set_audio_settings',{p_volume:v,p_muted:m})).then(({error})=>{if(error)setMessage('No se pudo guardar el ajuste de sonido.')}).catch(()=>setMessage('No se pudo guardar el ajuste de sonido.'))},300)}
 function ramp(to:number,done?:()=>void){
  const node=audio.current;if(!node)return
  if(frame.current!==undefined)cancelAnimationFrame(frame.current)
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){node.volume=to;done?.();return}
  const from=node.volume,start=performance.now()
  const tick=(now:number)=>{const amount=Math.min(1,(now-start)/350);node.volume=Math.max(0,Math.min(1,from+(to-from)*amount));if(amount<1)frame.current=requestAnimationFrame(tick);else{frame.current=undefined;done?.()}}
  frame.current=requestAnimationFrame(tick)
 }
 async function toggle(){
  const node=audio.current;if(!node||!track)return
  setMessage('')
  if(!node.paused){ramp(0,()=>node.pause());return}
  if(Date.now()-urlTime.current>540000){
   try{const signed=await client.storage.from('xodo-audio').createSignedUrl(track.object_path,600)
    if(signed.error||!signed.data?.signedUrl){setMessage('No se pudo cargar la música.');return}
    setUrl(signed.data.signedUrl);urlTime.current=Date.now();setMessage('Pista lista. Pulsa reproducir de nuevo.');return
   }catch{setMessage('No se pudo cargar la música.');return}
  }
  try{node.volume=0;await node.play();ramp(volume)}catch{setMessage('Pulsa reproducir para iniciar la música.')}
 }
 if(!enabled||!track||!url)return null
 return <aside className="music-player" data-expanded={expanded} onKeyDown={e=>{if(e.key==='Escape')setExpanded(false)}} aria-label="Reproductor de música"><audio ref={audio} src={url} muted={muted} preload="none" loop onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>setMessage('No se pudo reproducir la pista.')}/><button className="music-expand" aria-label="Controles de música" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}><Music2 size={17} aria-hidden="true"/></button><div className="music-name"><strong>{track.title}</strong><span>Música opcional</span></div><button aria-label={playing?'Pausar música':'Reproducir música'} onClick={()=>void toggle()}>{playing?<Pause size={18}/>:<Play size={18}/>}</button><button aria-label={muted?'Activar sonido':'Silenciar música'} onClick={()=>{const next=!muted;setMuted(next);save(volume,next)}}>{muted?<VolumeX size={18}/>:<Volume2 size={18}/>}</button><label className="music-volume">Volumen<input type="range" min="0" max="1" step="0.05" value={volume} onChange={e=>{const next=Number(e.target.value);setVolume(next);if(audio.current){if(frame.current!==undefined)cancelAnimationFrame(frame.current);audio.current.volume=next}save(next,muted)}}/></label>{message&&<p role="status">{message}</p>}</aside>
}

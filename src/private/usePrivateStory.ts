import {useCallback,useEffect,useRef,useState} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
import type {StoryPhoto} from '../intro/photos'
type MediaRow={id:string;object_path:string;content_hash:string;caption:string;position:number}
type StoryState={owner:string|null;phase:'checking'|'ready'|'opening'|'open';photos:StoryPhoto[];error:string}
const initial:StoryState={owner:null,phase:'checking',photos:[],error:''}
export function usePrivateStory(client:SupabaseClient|null,userId:string|undefined,role:string|null){
 const [state,setState]=useState<StoryState>(initial)
 const epoch=useRef(0)
 const loadPhotos=useCallback(async():Promise<StoryPhoto[]>=>{
  if(!client)return []
  const {data,error}=await client.from('media_assets').select('id,object_path,content_hash,caption,position').eq('section','intro').eq('state','published').order('position').order('created_at').limit(100)
  if(error)throw error
  const seen=new Set<string>()
  const unique=((data??[]) as MediaRow[]).filter(row=>{if(seen.has(row.content_hash))return false;seen.add(row.content_hash);return true}).slice(0,12)
  const signed=await Promise.all(unique.map(async row=>{const {data:signedData}=await client.storage.from('xodo-private').createSignedUrl(row.object_path,600);return signedData?.signedUrl?{id:row.id,url:signedData.signedUrl,alt:row.caption||'Un recuerdo de nuestra historia',order:row.position}:null}))
  return signed.filter(photo=>photo!==null)
 },[client])
 useEffect(()=>{
  if(!client||!userId||(role!=='recipient'&&role!=='admin'))return
  const revision=epoch
  const current=++revision.current
  const run=async()=>{
   if(role==='admin'){setState({...initial,owner:userId,phase:'ready'});return}
   setState({...initial,owner:userId})
   try{
    const {data,error}=await client.rpc('get_intro_seen')
    if(current!==epoch.current)return
    if(error)throw error
    if(data===true){setState({owner:userId,phase:'ready',photos:[],error:''});return}
    const photos=await loadPhotos()
    if(current===epoch.current){setState({owner:userId,phase:'open',photos,error:''});window.scrollTo({top:0})}
   }catch{if(current===epoch.current)setState({owner:userId,phase:'ready',photos:[],error:'No se pudo preparar la historia. Puedes abrirla manualmente.'})}
  }
  queueMicrotask(()=>{if(current===epoch.current)void run()})
  return()=>{revision.current++}
 },[client,userId,role,loadPhotos])
 const open=useCallback(async()=>{
  if(!client||!userId||(role!=='recipient'&&role!=='admin'))return
  const current=epoch.current;setState(s=>({...s,phase:'opening',error:''}))
  try{const photos=await loadPhotos();if(current===epoch.current){setState({owner:userId,phase:'open',photos,error:''});window.scrollTo({top:0})}}
  catch{if(current===epoch.current)setState({owner:userId,phase:'ready',photos:[],error:'No se pudo preparar la historia. Inténtalo de nuevo.'})}
 },[client,userId,role,loadPhotos])
 const finish=useCallback(async()=>{
  if(userId&&role==='admin'){setState({...initial,phase:'ready',owner:userId});window.scrollTo({top:0});return}
  if(!client||!userId||role!=='recipient')return
  const current=epoch.current
  try{
   const {error}=await client.rpc('mark_intro_seen')
   if(current===epoch.current){setState({owner:userId,phase:'ready',photos:[],error:error?'No se pudo guardar que viste la historia.':''});window.scrollTo({top:0})}
  }catch{if(current===epoch.current){setState({owner:userId,phase:'ready',photos:[],error:'No se pudo guardar que viste la historia.'});window.scrollTo({top:0})}}
 },[client,userId,role])
 return {state,open,finish}
}

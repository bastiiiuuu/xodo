import {inLibrary,selectArtwork,type Artwork} from './selectArtwork'
import {useCallback,useEffect,useLayoutEffect,useRef,useState,type ChangeEvent} from 'react'
import type {SupabaseClient} from '@supabase/supabase-js'
import {formatSantiago} from './dates'

type Asset={id:string;owner_id:string;object_path:string;section:string;coupon_id:number|null;state:string;caption:string;position:number;revision:number;created_at:string;is_cover:boolean}
type Completion={coupon_id:number}
const allowed=['image/jpeg','image/png','image/webp','image/heic','image/heif']
const maxInput=20*1024*1024
const maxOutput=6*1024*1024
class ImagePreparationError extends Error {}
async function prepareImage(file:File):Promise<Blob>{
 if(!allowed.includes(file.type)&&!(file.type===''&&/\.(heic|heif)$/i.test(file.name)))throw new ImagePreparationError('Usa imágenes JPEG, PNG, WebP, HEIC o HEIF.')
 if(file.size>maxInput)throw new ImagePreparationError('La imagen original supera 20 MB.')
 const bitmap=new Image()
 const url=URL.createObjectURL(file)
 try{
  bitmap.src=url
  try{await bitmap.decode()}
  catch{throw new ImagePreparationError('El dispositivo no pudo abrir esta imagen. Prueba a convertirla a JPEG o PNG.')}
  if(bitmap.width*bitmap.height>60_000_000)throw new ImagePreparationError('La imagen tiene demasiados píxeles.')
  const scale=Math.min(1,2000/Math.max(bitmap.width,bitmap.height))
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('No se pudo procesar la imagen.')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',.85))
  if(!blob||blob.size>maxOutput)throw new Error('No se pudo reducir la imagen a 6 MB.')
  return blob
 }finally{bitmap.removeAttribute('src');URL.revokeObjectURL(url)}
}
async function hashBlob(blob:Blob){const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')}
export function MediaManager({client,role,userId,coupons,albumRefresh,galleryFilter,setGalleryFilter,onArtwork}:{albumRefresh:number;onArtwork:(value:Artwork)=>void;galleryFilter:string;setGalleryFilter:(value:string)=>void;client:SupabaseClient;role:'admin'|'recipient';userId:string;coupons:{id:number;name:string}[]}){
 const albumName=(id:number)=>{
  const number=String(id).padStart(3,'0')
  const name=coupons.find(c=>c.id===id)?.name
  return name?number+' · '+name:'Momento '+number
 }
 const [assets,setAssets]=useState<Asset[]>([]),[urls,setUrls]=useState<Record<string,string>>({}),[completed,setCompleted]=useState<Completion[]>([])
 const [section,setSection]=useState(role==='admin'?'intro':'album'),[coupon,setCoupon]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false)
 const [viewing,setViewing]=useState<Asset|null>(null)
 const [galleryOrder,setGalleryOrder]=useState<'manual'|'newest'|'oldest'>('manual')
 const mounted=useRef(false)
 const refreshVersion=useRef(0),renewTimer=useRef<number|undefined>(undefined)
 const refresh=useCallback(async function refreshLibrary(){
  if(!mounted.current)return
  const version=++refreshVersion.current
  window.clearTimeout(renewTimer.current)
  try{
  const [a,c]=await Promise.all([client.from('media_assets').select('id,owner_id,object_path,section,coupon_id,state,caption,position,revision,created_at,is_cover').order('position').order('created_at',{ascending:false}),client.from('coupon_completions').select('coupon_id').order('coupon_id')])
  if(version!==refreshVersion.current)return
  if(a.error||c.error)throw new Error('library unavailable')
  const visible=((a.data??[]) as Asset[]).filter(inLibrary)
  setAssets(visible);setCompleted((c.data??[]) as Completion[])
  const published=visible.filter(item=>item.state==='published')
  const paths=[...new Set(published.map(item=>item.object_path))]
  const byPath=new Map<string,string>()
  for(let offset=0;offset<paths.length;offset+=50){
   const batch=paths.slice(offset,offset+50)
   const result=await client.storage.from('xodo-private').createSignedUrls(batch,60)
   if(version!==refreshVersion.current)return
   if(result.error)throw result.error
   for(const item of result.data){
    if(!item.error&&item.path&&item.signedUrl&&batch.includes(item.path))byPath.set(item.path,item.signedUrl)
   }
  }
  const links:Record<string,string>={}
  for(const item of published){
   const url=byPath.get(item.object_path)
   if(url)links[item.id]=url
  }
  setUrls(links)
  setViewing(previous=>previous&&links[previous.id]?visible.find(item=>item.id===previous.id)??null:null)
  setStatus(current=>current==='No se pudo cargar la biblioteca. Inténtalo nuevamente.'?'':current)
  onArtwork(selectArtwork(visible,links))
  if(visible.some(x=>x.state==='published'))renewTimer.current=window.setTimeout(()=>void refreshLibrary(),50000)
  }catch{
   if(version!==refreshVersion.current)return
   setAssets([]);setCompleted([]);setUrls({});setViewing(null)
   onArtwork({coupons:{}})
   setStatus('No se pudo cargar la biblioteca. Inténtalo nuevamente.')
   renewTimer.current=window.setTimeout(()=>void refreshLibrary(),50000)
  }
 },[client,onArtwork])
 useLayoutEffect(()=>{
  mounted.current=true;let active=true;const version=refreshVersion
  const onVisible=()=>{if(document.visibilityState==='visible')void refresh()}
  document.addEventListener('visibilitychange',onVisible)
  queueMicrotask(()=>{if(active)void refresh()})
  return()=>{mounted.current=false;active=false;version.current++;window.clearTimeout(renewTimer.current);document.removeEventListener('visibilitychange',onVisible)}
 },[refresh])
 useEffect(()=>{
  if(albumRefresh>0)queueMicrotask(()=>void refresh())
 },[albumRefresh,refresh])
 async function upload(event:ChangeEvent<HTMLInputElement>){
  const files=Array.from(event.target.files??[]);event.target.value='';if(!files.length)return
  if(section==='coupon'&&!coupons.some(item=>String(item.id)===coupon)){setStatus('Elige el cupón que quieres ilustrar.');return}
  if(section==='album'&&!coupon){setStatus('Selecciona una experiencia completada.');return}
  setBusy(true);setStatus('Preparando imágenes…')
  let successes=0,duplicates=0
  const errors=new Set<string>()
  const reserved=new Set<string>()
  for(const [index,file] of files.entries()){
   if(!mounted.current)return
   try{
    const stage=(verb:string)=>setStatus(verb+' imagen '+(index+1)+' de '+files.length+'…')
    stage('Procesando')
    const blob=await prepareImage(file);const hash=await hashBlob(blob)
    if(!mounted.current)return
    if(reserved.has(hash)){duplicates++;continue}
    stage('Reservando')
    const reservation=await client.rpc('reserve_media',{p_section:section,p_coupon_id:section==='album'||section==='coupon'?Number(coupon):null,p_mime:'image/jpeg',p_size:blob.size,p_hash:hash,p_caption:''})
    if(reservation.error?.code==='23505'){reserved.add(hash);duplicates++;continue}
    if(reservation.error||!reservation.data)throw new ImagePreparationError('No se pudo reservar una imagen. Comprueba el destino y vuelve a intentarlo.')
    reserved.add(hash)
    const asset=reservation.data as Asset
    if(!mounted.current)return
    stage('Subiendo')
    const result=await client.storage.from('xodo-private').upload(asset.object_path,blob,{contentType:'image/jpeg',upsert:false,cacheControl:'60'})
    if(result.error)throw new ImagePreparationError('No se pudo subir una imagen. Revisa las cargas pendientes.')
    if(!mounted.current)return
    stage('Publicando')
    const published=await client.rpc('publish_media',{p_asset_id:asset.id})
    if(published.error)throw new ImagePreparationError('La imagen quedó pendiente; aún no está publicada.')
    successes++
  }catch(error){errors.add(error instanceof ImagePreparationError?error.message:'No se pudo procesar o publicar una imagen. Revisa las cargas pendientes.')}
  }
  const summary=[successes===1?'1 imagen publicada.':successes+' imágenes publicadas.']
  if(duplicates)summary.push(duplicates===1?'Se omitió una imagen repetida.':'Se omitieron '+duplicates+' imágenes repetidas.')
  if(errors.size)summary.push(...errors)
  setStatus(summary.join(' '));setBusy(false);await refresh()
 }
 async function remove(asset:Asset){
  if(!window.confirm(asset.state==='pending'?'¿Descartar esta carga pendiente?':'¿Eliminar esta fotografía? Esta acción no se puede deshacer.'))return
  setBusy(true);setStatus('Eliminando imagen…')
  try{const result=await client.storage.from('xodo-private').remove([asset.object_path])
   if(result.error){setStatus('No se pudo eliminar el archivo.');return}
   const forgotten=await client.rpc('forget_media',{p_asset_id:asset.id})
   setStatus(forgotten.error?'Se eliminó el archivo, pero falta retirar el registro.':'Imagen eliminada.');await refresh()
  }catch{setStatus('No se pudo confirmar la eliminación. Actualiza la biblioteca antes de reintentar.')}
  finally{setBusy(false)}
 }
 async function retry(asset:Asset){
  setBusy(true);setStatus('Revisando la carga pendiente…')
  try{const result=await client.rpc('publish_media',{p_asset_id:asset.id})
   setStatus(result.error?'No se pudo publicar. Puedes descartar la carga y volver a seleccionar la imagen.':'Imagen publicada.');await refresh()
  }catch{setStatus('No se pudo confirmar la publicación. Actualiza la biblioteca antes de reintentar.')}
  finally{setBusy(false)}
 }
 async function download(asset:Asset){
  setBusy(true);try{const result=await client.storage.from('xodo-private').download(asset.object_path)
   if(result.error||!result.data){setStatus('No se pudo descargar la imagen.');return}
   const url=URL.createObjectURL(result.data);const a=document.createElement('a');a.href=url;a.download=`xodo-${asset.id}.jpg`;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),30000)
   setStatus('Descarga iniciada.')
  }catch{setStatus('No se pudo descargar la imagen.')}finally{setBusy(false)}
 }
 async function edit(asset:Asset,caption:string,position:number){
  setBusy(true);try{const result=await client.rpc('edit_media',{p_asset_id:asset.id,p_expected_revision:asset.revision,p_caption:caption,p_position:position})
   if(result.error){setStatus(result.error.code==='40001'?'La fotografía cambió en otra sesión. Actualiza la biblioteca.':'No se pudo guardar la información.');return}
   setStatus('Información guardada.');await refresh()
  }catch{setStatus('No se pudo confirmar el cambio. Actualiza la biblioteca antes de reintentar.')}finally{setBusy(false)}
 }
 async function setCover(asset:Asset){
  setBusy(true)
  try{const {error}=await client.rpc('set_album_cover',{p_asset_id:asset.id});setStatus(error?'No se pudo elegir la portada.':'Portada actualizada.');if(!error)await refresh()}
  catch{setStatus('No se pudo elegir la portada.')}
  finally{setBusy(false)}
 }
 return <section id="recuerdos" className="private-panel scrapbook"><p className="eyebrow">NUESTRA COLECCIÓN DE RECUERDOS</p><h2>{role==='admin'?'Fotografías privadas':'Nuestro álbum'}</h2>
 <details className="add-photos" open={role==='admin'}><summary>Añadir fotografías</summary><p>Las imágenes se convierten en el dispositivo a JPEG de hasta 2000 píxeles. HEIC y HEIF dependen de la compatibilidad del dispositivo.</p>
 {role==='admin'&&<label>Sección<select value={section} disabled={busy} onChange={e=>{setSection(e.target.value);setCoupon("")}}><option value="intro">Introducción</option><option value="home">Inicio</option><option value="access">Acceso</option><option value="coupon">Ilustración de cupón</option><option value="avatar">Retrato de Damari</option><option value="album">Álbum de una experiencia</option></select></label>}
 {section==='album'&&<label>Experiencia completada<select value={coupon} onChange={e=>setCoupon(e.target.value)}><option value="">Selecciona una experiencia</option>{completed.map(c=><option value={c.coupon_id} key={c.coupon_id}>{albumName(c.coupon_id)}</option>)}</select></label>}
 {section==='coupon'&&<label>Cupón para ilustrar<select value={coupon} disabled={busy} onChange={e=>setCoupon(e.target.value)}>
  <option value="">Elige un cupón</option>
  {coupons.map(c=><option key={c.id} value={c.id}>{String(c.id).padStart(3,'0')} · {c.name}</option>)}
 </select></label>}
 {(section==='coupon'||section==='avatar')&&<p>Solo se muestra en el espacio privado. Se usa la imagen con el número de orden más bajo. Si coinciden, se usa la más reciente.</p>}
 <p id="upload-visibility">Al seleccionarlas, las fotos se suben y aparecen automáticamente en la sección elegida del espacio privado.</p><label className="file-pick">Seleccionar imágenes<input aria-describedby="upload-visibility" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" multiple disabled={busy} onChange={e=>void upload(e)}/></label></details><p role="status">{status}</p>
 {assets.some(asset=>asset.is_cover&&asset.state==='published')&&<div className="album-covers" aria-label="Álbumes por experiencia">{assets.filter(asset=>asset.is_cover&&asset.state==='published'&&asset.coupon_id!==null).map(asset=><button key={asset.id} type="button" onClick={()=>setGalleryFilter(String(asset.coupon_id))}>{urls[asset.id]&&<img src={urls[asset.id]} alt=""/>}<span>{coupons.find(c=>c.id===asset.coupon_id)?.name??`Momento ${String(asset.coupon_id).padStart(3,'0')}`}</span></button>)}</div>}
 <div className="album-tools"><label>Ver recuerdos<select id="album-filter" value={galleryFilter} onChange={e=>setGalleryFilter(e.target.value)}><option value="all">Todas las fotografías</option><option value="album">Álbum de experiencias</option>{[...new Set([...completed.map(c=>c.coupon_id),...assets.filter(a=>a.section==='album'&&a.coupon_id!==null).map(a=>a.coupon_id as number)])].sort((a,b)=>a-b).map(id=><option key={id} value={String(id)}>{albumName(id)}</option>)}</select></label>
 <label>Ordenar recuerdos<select value={galleryOrder} onChange={e=>setGalleryOrder(e.target.value as 'manual'|'newest'|'oldest')}><option value="manual">Orden elegido</option><option value="newest">Más recientes primero</option><option value="oldest">Más antiguos primero</option></select></label></div>
 {/^\d+$/.test(galleryFilter)&&!assets.some(asset=>asset.section==='album'&&String(asset.coupon_id)===galleryFilter)&&<p className="future-print">Aún no hay fotos de este momento.</p>}
 {(galleryFilter==='all'&&!assets.length||galleryFilter==='album'&&!assets.some(a=>a.section==='album'))&&<p className="future-print">Aquí irá nuestra primera foto.</p>}
 <div className="media-grid">{assets.filter(asset=>galleryFilter==='all'||(asset.section==='album'&&(galleryFilter==='album'||String(asset.coupon_id)===galleryFilter))).sort((a,b)=>galleryOrder==='manual'?0:(galleryOrder==='newest'?-1:1)*a.created_at.localeCompare(b.created_at)).map(asset=>{const canManage=role==='admin'||asset.owner_id===userId;return <article key={asset.id}>{urls[asset.id]?<button className="media-preview" aria-label={`Ampliar ${asset.caption||'fotografía'}`} onClick={()=>setViewing(asset)}><img src={urls[asset.id]} alt="" loading="lazy"/></button>:<div className="media-pending">{asset.state==='pending'?'Pendiente':'Vista previa no disponible'}</div>}<p>{asset.caption||({intro:'Introducción',album:'Recuerdo',coupon:'Ilustración',avatar:'Retrato',access:'Acceso',home:'Inicio'}[asset.section]??'Foto')}{asset.coupon_id?` · momento ${asset.coupon_id}`:''}{asset.is_cover?' · Portada':''}</p>{asset.created_at&&<p>Agregada el {formatSantiago(asset.created_at)} · {asset.owner_id===userId?'por ti':'por la otra persona'}</p>}{asset.section==='album'&&asset.state==='published'&&!asset.is_cover&&<button disabled={busy} onClick={()=>void setCover(asset)}>Elegir como portada</button>}{asset.state==='published'&&<button disabled={busy} onClick={()=>void download(asset)}>Descargar</button>}{asset.state==='pending'&&asset.owner_id===userId&&<button disabled={busy} onClick={()=>void retry(asset)}>Reintentar publicación</button>}{canManage&&<button disabled={busy} onClick={()=>void remove(asset)}>{asset.state==='pending'?'Descartar':'Eliminar'}</button>}{canManage&&asset.state==='published'&&<MediaEdit key={`${asset.id}:${asset.revision}`} asset={asset} busy={busy} onSave={(caption,position)=>void edit(asset,caption,position)}/>}</article>})}</div>
 <button onClick={()=>void refresh()} disabled={busy}>Actualizar biblioteca</button>
 {viewing&&urls[viewing.id]&&<MediaViewer src={urls[viewing.id]} caption={viewing.caption} onClose={()=>setViewing(null)}/>}</section>
}
function MediaViewer({src,caption,onClose}:{src:string;caption:string;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const node=dialog.current;if(node&&!node.open)node.showModal()},[])
 return <dialog ref={dialog} className="media-viewer" aria-label="Fotografía ampliada" onClose={onClose}><button onClick={()=>dialog.current?.close()} autoFocus>Cerrar</button><img src={src} alt={caption||'Recuerdo ampliado'}/>{caption&&<p>{caption}</p>}</dialog>
}
function MediaEdit({asset,busy,onSave}:{asset:Asset;busy:boolean;onSave:(caption:string,position:number)=>void}){
 const [caption,setCaption]=useState(asset.caption),[position,setPosition]=useState(String(asset.position))
 return <details><summary>Editar información</summary><label>Descripción<input maxLength={300} value={caption} onChange={e=>setCaption(e.target.value)}/></label><label>Orden<input type="number" min="0" max="100000" step="1" value={position} onChange={e=>setPosition(e.target.value)}/></label><button disabled={busy||position.trim()===''||!Number.isInteger(Number(position))||Number(position)<0||Number(position)>100000} onClick={()=>onSave(caption,Number(position))}>Guardar</button></details>
}

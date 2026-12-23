export type StoryPhoto = { id:string; url:string; alt:string; order?:number }
/** Stable manual order, with each asset and URL used at most once. */
export function arrangePhotos(photos:StoryPhoto[], limit=12):StoryPhoto[] {
  const seenIds=new Set<string>(), seenUrls=new Set<string>()
  return photos.map((photo,index)=>({photo,index})).sort((a,b)=>(a.photo.order??Number.MAX_SAFE_INTEGER)-(b.photo.order??Number.MAX_SAFE_INTEGER)||a.index-b.index)
    .filter(({photo})=>{if(!photo.id||!photo.url||seenIds.has(photo.id)||seenUrls.has(photo.url))return false;seenIds.add(photo.id);seenUrls.add(photo.url);return true})
    .slice(0,Math.max(0,limit)).map(({photo})=>photo)
}

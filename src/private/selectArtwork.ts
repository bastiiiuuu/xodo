export type Artwork={avatar?:string;coupons:Record<number,string>}
type Row={id:string;section:string;coupon_id:number|null;state:string}

// The editor and edit_media reserve 0–100000 for active artwork.
// Retired sets keep their original order above this range for easy restoration.
export function inLibrary(row:{section:string;position:number}){
 return !(row.section==='coupon' && row.position>100000)
}

// The library returns lowest position first, newest first for ties.
export function selectArtwork(rows:Row[],urls:Record<string,string>):Artwork {
 const result:Artwork={coupons:{}}
 for(const row of rows){
  const url=urls[row.id]
  if(row.state!=='published'||!url)continue
  if(row.section==='avatar')result.avatar??=url
  if(row.section==='coupon'&&row.coupon_id!==null&&row.coupon_id>=1&&row.coupon_id<=30)
   result.coupons[row.coupon_id]??=url
 }
 return result
}

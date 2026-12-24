export type Artwork={avatar?:string;coupons:Record<number,string>}
type Row={id:string;section:string;coupon_id:number|null;state:string}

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

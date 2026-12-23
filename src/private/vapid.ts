export function decodeVapidPublicKey(value:string):Uint8Array<ArrayBuffer>{
 if(!/^[A-Za-z0-9_-]{87}$/.test(value))throw new Error('Invalid public VAPID key')
 const bytes=atob((value+'='.repeat((4-value.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/'))
 const result=new Uint8Array(bytes.length)
 for(let i=0;i<bytes.length;i++)result[i]=bytes.charCodeAt(i)
 if(result.length!==65||result[0]!==4)throw new Error('Invalid public VAPID key')
 return result
}

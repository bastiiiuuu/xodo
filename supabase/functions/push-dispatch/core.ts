export type PushJob={job_id:string;lease_id:string;endpoint:string;p256dh:string;auth_key:string}
export type Outcome={outcome:'delivered'|'retry'|'gone'|'permanent';code:null|'TRANSIENT'|'RATE_LIMIT'|'INVALID_ENDPOINT'|'OTHER'}
export type Queue={claim:()=>Promise<PushJob[]>;finish:(job:PushJob,result:Outcome)=>Promise<void>}
export type Sender=(job:PushJob)=>Promise<void>

/** Defense in depth: never dispatch arbitrary URLs from database content. */
export function allowedPushEndpoint(value:string):boolean{
 try{
  if(value.length>2048||!value.startsWith('https://'))return false
  const url=new URL(value),host=url.hostname
  const apple=/^(?:[a-z0-9-]+\.)+push\.apple\.com$/.test(host)
  return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&!url.hash&&url.pathname!=='/'&&
   (host==='fcm.googleapis.com'||host==='updates.push.services.mozilla.com'||apple||/^[a-z0-9-]+[.]notify[.]windows[.]com$/.test(host))
 }catch{return false}
}
export function classifyPushError(error:unknown):Outcome{
 const status=typeof error==='object'&&error!==null&&'statusCode' in error?(error as {statusCode:unknown}).statusCode:undefined
 if(status===404||status===410)return {outcome:'gone',code:'INVALID_ENDPOINT'}
 if(status===429)return {outcome:'retry',code:'RATE_LIMIT'}
 if(typeof status==='number'&&(status===408||status>=500))return {outcome:'retry',code:'TRANSIENT'}
 if(typeof status==='number'&&status>=400&&status<500)return {outcome:'permanent',code:'OTHER'}
 return {outcome:'retry',code:'TRANSIENT'}
}
/** At-least-once delivery: a crash between provider acceptance and acknowledgement may duplicate. */
export async function dispatchBatch(queue:Queue,send:Sender):Promise<{claimed:number;acknowledgementFailures:number}>{
 const jobs=await queue.claim()
 let acknowledgementFailures=0
 await Promise.all(jobs.map(async job=>{
  let result:Outcome
  if(!allowedPushEndpoint(job.endpoint))result={outcome:'permanent',code:'INVALID_ENDPOINT'}
  else {try{await send(job);result={outcome:'delivered',code:null}}catch(error){result=classifyPushError(error)}}
  try{await queue.finish(job,result)}catch{acknowledgementFailures++}
 }))
 return {claimed:jobs.length,acknowledgementFailures}
}

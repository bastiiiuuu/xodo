// Trusted server process only. No user input, alternate hosts or redirects.
export async function dispatchOnce(project,serviceKey,send=fetch){
 if(!/^[a-z0-9]{20}$/.test(project)||typeof serviceKey!=='string'||!/^sb_secret_[A-Za-z0-9_-]+$/.test(serviceKey))
  throw Error('Invalid server configuration')
 const response=await send('https://'+project+'.supabase.co/functions/v1/push-dispatch',{
  method:'POST',headers:{apikey:serviceKey},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(25000)
 })
 if(response.status!==200)throw Error('Dispatcher unavailable')
 const {claimed,acknowledgementFailures}=await response.json()
 if(!Number.isInteger(claimed)||claimed<0||claimed>5||acknowledgementFailures!==0)
  throw Error('Incomplete dispatch')
 return claimed
}

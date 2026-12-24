import {describe,it,expect} from 'vitest'
import {allowedPushEndpoint,classifyPushError,dispatchBatch,type PushJob,type Outcome} from '../functions/push-dispatch/core'
const job=(id:string,endpoint='https://fcm.googleapis.com/fcm/send/example'):PushJob=>({job_id:id,lease_id:`lease-${id}`,endpoint,p256dh:'public-test-key',auth_key:'auth-test-key'})
describe('emisor de cola push',()=>{
 it('restringe destinos HTTPS y rechaza credenciales, puertos y dominios manipulados',()=>{
  for(const url of ['https://fcm.googleapis.com/fcm/send/a','https://updates.push.services.mozilla.com/wpush/v2/a','https://web.push.apple.com/QT/a','https://wns2-ln2p.notify.windows.com/w/?token=test'])expect(allowedPushEndpoint(url)).toBe(true)
  for(const url of ['https://wns2.notify.windows.com.evil.invalid/w/?token=test','https://wns2.notify.windows.com@evil.invalid/w/','http://fcm.googleapis.com/a','https://fcm.googleapis.com.evil.invalid/a','https://fcm.googleapis.com@evil.invalid/a','https://fcm.googleapis.com:444/a','https://web.push.apple.com.evil.invalid/a','https://127.0.0.1/a','https://fcm.googleapis.com/a#fragment'])expect(allowedPushEndpoint(url)).toBe(false)
 })
 it('clasifica sin copiar los detalles de error privados',()=>{
  expect(classifyPushError({statusCode:410,body:'private'})).toEqual({outcome:'gone',code:'INVALID_ENDPOINT'})
  expect(classifyPushError({statusCode:429})).toEqual({outcome:'retry',code:'RATE_LIMIT'})
  expect(classifyPushError({statusCode:503})).toEqual({outcome:'retry',code:'TRANSIENT'})
  expect(classifyPushError({statusCode:403})).toEqual({outcome:'permanent',code:'OTHER'})
 })
 it('no envía destinos prohibidos y confirma solo resultados sanitizados',async()=>{
  const jobs=[job('ok'),job('expired'),job('unsafe','https://internal.invalid/secret')],finished:Array<{id:string;result:Outcome}>=[],sent:string[]=[]
  const queue={claim:async()=>jobs,finish:async(j:PushJob,result:Outcome)=>{finished.push({id:j.job_id,result})}}
  const result=await dispatchBatch(queue,async j=>{sent.push(j.job_id);if(j.job_id==='expired')throw {statusCode:410,body:'token-secret'}})
  expect(sent.sort()).toEqual(['expired','ok']);expect(result).toEqual({claimed:3,acknowledgementFailures:0})
  expect(finished.find(x=>x.id==='unsafe')?.result).toEqual({outcome:'permanent',code:'INVALID_ENDPOINT'})
  expect(JSON.stringify(finished)).not.toContain('token-secret')
 })
 it('informa de errores de confirmación sin exponer la suscripción',async()=>{
  const result=await dispatchBatch({claim:async()=>[job('ok')],finish:async()=>{throw new Error('endpoint-secret')}},async()=>{})
  expect(result).toEqual({claimed:1,acknowledgementFailures:1});expect(JSON.stringify(result)).not.toContain('endpoint-secret')
 })
})

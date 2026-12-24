import {expect,it,vi} from 'vitest'
import {dispatchOnce} from '../operations/push/dispatch.mjs'
const project='a'.repeat(20)
const key='sb_secret_test_dummy'
it('despacha un único lote al proyecto configurado y evita redirecciones',async()=>{
 const send=vi.fn(async()=>Response.json({claimed:2,acknowledgementFailures:0}))
 expect(await dispatchOnce(project,key,send)).toBe(2)
 expect(send).toHaveBeenCalledTimes(1)
 expect(send).toHaveBeenCalledWith('https://'+project+'.supabase.co/functions/v1/push-dispatch',
  expect.objectContaining({method:'POST',headers:{apikey:key},redirect:'error',cache:'no-store'}))
})
it('no envía una petición si falta la configuración de servidor',async()=>{
 const send=vi.fn()
 await expect(dispatchOnce('',key,send)).rejects.toThrow()
 await expect(dispatchOnce(project,'',send)).rejects.toThrow()
 expect(send).not.toHaveBeenCalled()
})
it('informa del error sin repetir el envío ni imprimir respuestas privadas',async()=>{
 for(const reply of [new Response('private',{status:503}),Response.json({claimed:6,acknowledgementFailures:0}),Response.json({claimed:1,acknowledgementFailures:1})]){
  const send=vi.fn(async()=>reply)
  await expect(dispatchOnce(project,key,send)).rejects.toThrow(/^(Dispatcher unavailable|Incomplete dispatch)$/)
  expect(send).toHaveBeenCalledTimes(1)
 }
})

import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {describe,it,expect} from 'vitest'
describe('service worker: avisos privados',()=>{
 it('ignora el contenido recibido y solo abre el ámbito de la app',async()=>{
  const listeners:Record<string,(event:any)=>void>={},shown:Array<{title:string,options:Record<string,unknown>}>=[],opened:string[]=[]
  const scope='https://example.invalid/xodo/'
  const self={registration:{scope,showNotification:async(title:string,options:Record<string,unknown>)=>{shown.push({title,options})}},clients:{matchAll:async()=>[{url:'https://other.invalid/',focus:async()=>{throw new Error('wrong client')}}],openWindow:async(url:string)=>{opened.push(url)}},addEventListener:(name:string,callback:(event:any)=>void)=>{listeners[name]=callback}}
  runInNewContext(await readFile('public/sw.js','utf8'),{self,URL,Response,caches:{}})
  let pending:Promise<unknown>|undefined
  listeners.push({data:{text:()=> 'private content'},waitUntil:(p:Promise<unknown>)=>{pending=p}});await pending
  expect(shown).toHaveLength(1);expect(JSON.stringify(shown)).not.toContain('private content')
  listeners.notificationclick({notification:{close:()=>{}},waitUntil:(p:Promise<unknown>)=>{pending=p}});await pending
  expect(opened).toEqual([scope])
 })
})

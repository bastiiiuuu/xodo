import {describe,it,expect} from 'vitest'
import {decodeVapidPublicKey} from './vapid'
describe('clave pública VAPID',()=>{
 it('acepta el formato de punto público sin comprimir y rechaza entradas inválidas',()=>{
  const bytes=new Uint8Array(65);bytes[0]=4;const encoded=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
  expect(decodeVapidPublicKey(encoded)).toEqual(bytes)
  expect(()=>decodeVapidPublicKey('short')).toThrow()
  expect(()=>decodeVapidPublicKey('A'.repeat(87))).toThrow()
 })
})

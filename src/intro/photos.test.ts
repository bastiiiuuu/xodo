import {describe,expect,it} from 'vitest'
import {arrangePhotos} from './photos'
describe('fotografías de la historia',()=>{
 it('respeta el orden manual y evita repetir identificadores y archivos',()=>{
  const photos=[{id:'a',url:'one',alt:'',order:3},{id:'b',url:'two',alt:'',order:1},{id:'a',url:'three',alt:'',order:4},{id:'c',url:'two',alt:'',order:2},{id:'d',url:'four',alt:''}]
  expect(arrangePhotos(photos).map(p=>p.id)).toEqual(['b','a','d'])
  expect(arrangePhotos(photos,2).map(p=>p.id)).toEqual(['b','a'])
 })
})

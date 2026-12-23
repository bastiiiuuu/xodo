import {describe,expect,it} from 'vitest'
import {christmasCountdown} from './christmas'
describe('Navidad en Santiago',()=>{
 it('cambia de año al comenzar el 25 de diciembre en Santiago',()=>{
  expect(christmasCountdown('2026-12-25T02:59:59Z')).toEqual({year:2026,days:1})
  expect(christmasCountdown('2026-12-25T03:00:00Z')).toEqual({year:2027,days:365})
 })
 it('utiliza días de calendario, incluso en años bisiestos',()=>{
  expect(christmasCountdown('2028-01-01T15:00:00Z')).toEqual({year:2028,days:359})
 })
})

import { describe, expect, it } from 'vitest'
import { formatSantiago, santiagoToInstant } from './dates'
describe('fechas de Santiago',()=>{
 it('convierte horas de verano e invierno sin depender de la zona del dispositivo',()=>{
  expect(santiagoToInstant('2027-01-10T12:00')).toBe('2027-01-10T15:00:00Z')
  expect(santiagoToInstant('2027-06-10T12:00')).toBe('2027-06-10T16:00:00Z')
  expect(formatSantiago('2027-01-10T15:00:00Z')).toContain('12:00')
 })
 it('rechaza entradas inválidas',()=>expect(()=>santiagoToInstant('invalida')).toThrow())
})

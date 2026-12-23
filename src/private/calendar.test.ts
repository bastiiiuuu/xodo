import {describe,it,expect} from 'vitest'
import {Temporal} from '@js-temporal/polyfill'
import {calendarEvents,monthDays,santiagoDate} from './calendar'
describe('calendario en Santiago',()=>{
 it('asigna los instantes al día local y maneja medianoche y horario de invierno',()=>{
  expect(santiagoDate('2027-01-01T02:59:00Z')).toBe('2026-12-31')
  expect(santiagoDate('2027-01-01T03:00:00Z')).toBe('2027-01-01')
  expect(santiagoDate('2027-06-01T03:59:00Z')).toBe('2027-05-31')
 })
 it('muestra una propuesta aparte y omite las canceladas',()=>{
  const result=calendarEvents([{id:'a',coupon_id:1,status:'rescheduled',scheduled_for:'2027-01-05T15:00:00Z',proposed_for:'2027-01-06T15:00:00Z'},{id:'b',coupon_id:2,status:'cancelled',scheduled_for:'2027-01-04T15:00:00Z',proposed_for:null}])
  expect(result).toHaveLength(2);expect(result.map(e=>e.date)).toEqual(['2027-01-05','2027-01-06']);expect(result[1].label).toContain('pendiente')
 })
 it('empieza en lunes y cruza correctamente meses y años',()=>{
  const days=monthDays(Temporal.PlainDate.from('2027-01-20'))
  expect(days).toHaveLength(42);expect(days[0].toString()).toBe('2026-12-28');expect(days[41].toString()).toBe('2027-02-07')
 })
})

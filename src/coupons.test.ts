import { describe, expect, it } from 'vitest'
import { coupons, notice } from './coupons'

describe('catálogo', () => {
  it('contiene exactamente 30 experiencias con identificadores únicos', () => {
    expect(coupons).toHaveLength(30)
    expect(new Set(coupons.map(c => c.id)).size).toBe(30)
    expect(coupons.map(c => c.id)).toEqual(Array.from({length:30}, (_, i) => i+1))
  })
  it('conserva la anticipación y el beneficio ilimitado del catálogo', () => {
    expect(coupons[20]).toMatchObject({name:'Abrazos infinitos', hours:0})
    expect(notice(coupons[29].hours)).toBe('15 días de anticipación')
    expect(notice(coupons[0].hours)).toBe('48 horas de anticipación')
  })
})

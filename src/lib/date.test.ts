import { describe, expect, it } from 'vitest'
import { addDays, ageFrom, fromKey, toKey, weekOf } from './date'

describe('dates', () => {
  it('round-trips a key', () => {
    expect(toKey(fromKey('2026-12-05'))).toBe('2026-12-05')
  })

  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('weeks start on Monday', () => {
    // 2026-12-05 is a Saturday
    expect(weekOf('2026-12-05')).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    // a Sunday belongs to the week that started the Monday before
    expect(weekOf('2026-12-06')[0]).toBe('2026-11-30')
  })

  it('age counts whole years and turns over on the birthday', () => {
    expect(ageFrom('2001-12-05', '2026-12-04')).toBe(24)
    expect(ageFrom('2001-12-05', '2026-12-05')).toBe(25)
    expect(ageFrom('not a date', '2026-12-05')).toBe(0)
  })
})

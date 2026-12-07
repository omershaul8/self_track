import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, dosesFor, isActiveOn, isOverdue, supplyFor } from './schedule'
import type { DoseLog, Medication } from './types'

const med: Medication = {
  id: 'm1', name: 'Vit D', dose: '1000 IU', notes: '',
  times: ['20:00', '08:00'], days: [1, 3, 5],
  startDate: '2026-12-01', endDate: '2026-12-31',
}

describe('schedule', () => {
  it('respects weekdays and date range', () => {
    expect(isActiveOn(med, '2026-12-07')).toBe(true) // Monday
    expect(isActiveOn(med, '2026-12-08')).toBe(false) // Tuesday
    expect(isActiveOn(med, '2026-11-30')).toBe(false)
    expect(isActiveOn(med, '2027-01-04')).toBe(false)
  })
  it('sorts doses by time and joins logs', () => {
    const log: DoseLog = { id: 'm1|2026-12-07|08:00', medId: 'm1', date: '2026-12-07', time: '08:00', status: 'taken', at: '' }
    const d = dosesFor([med], [log], '2026-12-07')
    expect(d.map((x) => x.time)).toEqual(['08:00', '20:00'])
    expect(d[0].log?.status).toBe('taken')
    expect(d[1].log).toBeUndefined()
  })
  it('flags overdue only when pending and past due', () => {
    const [first] = dosesFor([med], [], '2026-12-07')
    expect(isOverdue(first, new Date(2026, 11, 7, 7, 59))).toBe(false)
    expect(isOverdue(first, new Date(2026, 11, 7, 8, 0))).toBe(true)
  })
  it('adds days across month boundary', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  describe('supply', () => {
    const daily: Medication = { ...med, days: [0, 1, 2, 3, 4, 5, 6], times: ['08:00'], endDate: undefined, pillsLeft: 10 }
    it('is null when not tracking', () => {
      expect(supplyFor({ ...daily, pillsLeft: undefined }, '2026-12-07', 1)).toBeNull()
    })
    it('runs out after pills are used up and flags low', () => {
      const s = supplyFor(daily, '2026-12-07', 1)!
      expect(s.runOutDate).toBe('2026-12-17') // 10 pills cover Dec 7..16
      expect(s.daysLeft).toBe(10)
      expect(s.low).toBe(false)
      expect(supplyFor({ ...daily, pillsLeft: 5 }, '2026-12-07', 1)!.low).toBe(true)
    })
    it('honours pills per dose and today pending count', () => {
      const s = supplyFor({ ...daily, pillsLeft: 4, pillsPerDose: 2 }, '2026-12-07', 0)!
      expect(s.runOutDate).toBe('2026-12-10') // 2 pills/day: Dec 8, 9 covered
    })
    it('is null when the course ends first', () => {
      expect(supplyFor({ ...daily, pillsLeft: 100, endDate: '2026-12-20' }, '2026-12-07', 1)).toBeNull()
    })
  })

  describe('every N days', () => {
    const every3: Medication = { ...med, days: [], intervalDays: 3, startDate: '2026-12-01', endDate: undefined }
    it('is active on the start date and every N days after', () => {
      const on = ['2026-12-01', '2026-12-04', '2026-12-07', '2027-01-03'].map((d) => isActiveOn(every3, d))
      const off = ['2026-12-02', '2026-12-03', '2026-12-08', '2026-11-28'].map((d) => isActiveOn(every3, d))
      expect(on).toEqual([true, true, true, true])
      expect(off).toEqual([false, false, false, false])
    })
    it('ignores weekdays and respects end date', () => {
      expect(isActiveOn({ ...every3, days: [2] }, '2026-12-04')).toBe(true)
      expect(isActiveOn({ ...every3, endDate: '2026-12-05' }, '2026-12-07')).toBe(false)
    })
    it('counts days across DST changes', () => {
      expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31)
      expect(daysBetween('2026-10-20', '2026-11-05')).toBe(16)
    })
    it('feeds the supply estimate', () => {
      const s = supplyFor({ ...every3, times: ['08:00'], pillsLeft: 2 }, '2026-12-01', 1)!
      expect(s.runOutDate).toBe('2026-12-07') // Dec 1 and Dec 4 covered, Dec 7 not
    })
  })
})

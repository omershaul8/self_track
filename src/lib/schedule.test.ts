import { describe, expect, it } from 'vitest'
import { addDays, dosesFor, isActiveOn, isOverdue } from './schedule'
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
})

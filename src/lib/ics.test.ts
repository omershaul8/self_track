import { describe, expect, it } from 'vitest'
import { buildIcs } from './ics'
import type { Medication } from './types'

const base: Medication = { id: 'a', name: 'X', dose: '', notes: '', times: ['08:00'], days: [], startDate: '2026-12-01' }

describe('ics', () => {
  it('uses a daily interval rule for every-N-days meds', () => {
    const ics = buildIcs([{ ...base, intervalDays: 3 }], new Date(2026, 11, 1))
    expect(ics).toContain('RRULE:FREQ=DAILY;INTERVAL=3')
    expect(ics).toContain('DTSTART:20261201T080000')
  })
  it('uses weekly BYDAY for weekday meds', () => {
    expect(buildIcs([{ ...base, days: [1, 3] }])).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE')
  })
})

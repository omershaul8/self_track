import type { Medication } from './types'
import { DEFAULT_REFILL_DAYS, addDays, supplyFor, toDateStr } from './schedule'

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const compact = (d: string) => d.replace(/-/g, '')
const esc = (s: string) => s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n')

const isInterval = (med: Medication) => !!med.intervalDays && med.intervalDays > 1

/** First date on/after startDate that the med is taken (startDate itself in interval mode). */
function firstOccurrence(med: Medication): string {
  if (isInterval(med)) return compact(med.startDate)
  const [y, m, d] = med.startDate.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  for (let i = 0; i < 7 && !med.days.includes(dt.getDay()); i++) dt.setDate(dt.getDate() + 1)
  return `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}`
}

/** Recurring calendar events with an alarm at event time, one per med per time. */
export function buildIcs(meds: Medication[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//self_track//EN', 'CALSCALE:GREGORIAN']
  for (const med of meds) {
    if (!isInterval(med) && !med.days.length) continue
    for (const time of med.times) {
      const hhmm = time.replace(':', '') + '00'
      const rrule = isInterval(med)
        ? ['FREQ=DAILY', `INTERVAL=${med.intervalDays}`]
        : ['FREQ=WEEKLY', `BYDAY=${med.days.map((d) => DAYS[d]).join(',')}`]
      if (med.endDate) rrule.push(`UNTIL=${compact(med.endDate)}T235959`)
      const title = `💊 ${med.name}${med.dose ? ' – ' + med.dose : ''}`
      lines.push(
        'BEGIN:VEVENT',
        `UID:${med.id}-${hhmm}@self_track`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${firstOccurrence(med)}T${hhmm}`,
        'DURATION:PT10M',
        `RRULE:${rrule.join(';')}`,
        `SUMMARY:${esc(title)}`,
        ...(med.notes ? [`DESCRIPTION:${esc(med.notes)}`] : []),
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:PT0S', 'END:VALARM',
        'END:VEVENT',
      )
    }
  }
  // One-off refill reminder per tracked med, N days before the estimated run-out.
  const today = toDateStr(now)
  for (const med of meds) {
    const s = supplyFor(med, today, med.times.length)
    if (!s) continue
    const notBefore = addDays(today, 1)
    let day = addDays(s.runOutDate, -(med.refillDays ?? DEFAULT_REFILL_DAYS))
    if (day < notBefore) day = notBefore
    const title = `Refill ${med.name}`
    lines.push(
      'BEGIN:VEVENT',
      `UID:${med.id}-refill@self_track`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${compact(day)}T090000`,
      'DURATION:PT10M',
      `SUMMARY:${esc(title)}`,
      `DESCRIPTION:${esc(`About ${med.pillsLeft} pills left as of ${today}`)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:PT0S', 'END:VALARM',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n') + '\r\n'
}

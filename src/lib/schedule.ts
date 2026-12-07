import type { Dose, DoseLog, Medication } from './types'

export const pad = (n: number) => String(n).padStart(2, '0')

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return toDateStr(d)
}

export const doseId = (medId: string, date: string, time: string) => `${medId}|${date}|${time}`

/** Whole days from a to b (DST-safe). */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000)
}

export function isActiveOn(med: Medication, date: string): boolean {
  if (date < med.startDate) return false
  if (med.endDate && date > med.endDate) return false
  if (med.intervalDays && med.intervalDays > 1) return daysBetween(med.startDate, date) % med.intervalDays === 0
  return med.days.includes(parseDate(date).getDay())
}

/** All scheduled doses for a date, sorted by time, joined with any log. */
export function dosesFor(meds: Medication[], logs: DoseLog[], date: string): Dose[] {
  const byId = new Map(logs.map((l) => [l.id, l]))
  const out: Dose[] = []
  for (const med of meds) {
    if (!isActiveOn(med, date)) continue
    for (const time of med.times) {
      const id = doseId(med.id, date, time)
      out.push({ med, date, time, id, log: byId.get(id) })
    }
  }
  return out.sort((a, b) => a.time.localeCompare(b.time) || a.med.name.localeCompare(b.med.name))
}

/** A dose is overdue when pending and its time has passed by more than `graceMin`. */
export function isOverdue(dose: Dose, now: Date, graceMin = 0): boolean {
  if (dose.log) return false
  const [h, m] = dose.time.split(':').map(Number)
  const due = parseDate(dose.date)
  due.setHours(h, m + graceMin, 0, 0)
  return now.getTime() >= due.getTime()
}

export function formatTime(t: string): string {
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`
}

export const DEFAULT_REFILL_DAYS = 7

export interface Supply {
  /** First date the pills on hand no longer cover the scheduled doses */
  runOutDate: string
  /** Whole days from `today` until runOutDate (0 = can't cover today's remaining doses) */
  daysLeft: number
  low: boolean
}

/**
 * Estimates when the pills on hand run out. `pendingToday` is how many of today's
 * doses are still untaken; later days use the full schedule. Returns null if not
 * tracking, or the course ends before the pills would.
 */
export function supplyFor(med: Medication, today: string, pendingToday: number): Supply | null {
  if (med.pillsLeft === undefined) return null
  const per = med.pillsPerDose ?? 1
  let left = med.pillsLeft
  for (let i = 0; i < 730; i++) {
    const date = addDays(today, i)
    if (med.endDate && date > med.endDate) return null
    const doses = i === 0 ? (isActiveOn(med, date) ? pendingToday : 0) : isActiveOn(med, date) ? med.times.length : 0
    const need = doses * per
    if (need > left) return { runOutDate: date, daysLeft: i, low: i <= (med.refillDays ?? DEFAULT_REFILL_DAYS) }
    left -= need
  }
  return null
}

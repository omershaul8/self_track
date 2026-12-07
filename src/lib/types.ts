export interface Medication {
  id: string
  name: string
  dose: string
  notes: string
  /** "HH:MM" 24h local times */
  times: string[]
  /** 0 = Sunday … 6 = Saturday */
  days: number[]
  /** If set (>= 2), repeat every N days counted from startDate and ignore `days` */
  intervalDays?: number
  /** "YYYY-MM-DD" */
  startDate: string
  endDate?: string
  /** Pills on hand; undefined = not tracking supply */
  pillsLeft?: number
  /** Pills used per dose (default 1) */
  pillsPerDose?: number
  /** Warn when this many days of supply are left (default 7) */
  refillDays?: number
}

export interface DoseLog {
  /** `${medId}|${date}|${time}` */
  id: string
  medId: string
  date: string
  time: string
  status: 'taken' | 'skipped'
  at: string
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export interface Meal {
  id: string
  date: string
  type: MealType
  at: string
}

export interface Dose {
  med: Medication
  date: string
  time: string
  id: string
  log?: DoseLog
}

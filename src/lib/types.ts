export interface Medication {
  id: string
  name: string
  dose: string
  notes: string
  /** "HH:MM" 24h local times */
  times: string[]
  /** 0 = Sunday … 6 = Saturday */
  days: number[]
  /** "YYYY-MM-DD" */
  startDate: string
  endDate?: string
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

import { useCallback, useEffect, useState } from 'react'
import { getAll, put, remove } from './db'
import type { DoseLog, Meal, Medication } from './types'

export function useData() {
  const [meds, setMeds] = useState<Medication[]>([])
  const [logs, setLogs] = useState<DoseLog[]>([])
  const [meals, setMeals] = useState<Meal[]>([])
  const [ready, setReady] = useState(false)

  const reload = useCallback(async () => {
    const [m, l, e] = await Promise.all([getAll('meds'), getAll('logs'), getAll('meals')])
    setMeds(m); setLogs(l); setMeals(e); setReady(true)
  }, [])
  useEffect(() => { void reload() }, [reload])

  return {
    meds, logs, meals, ready, reload,
    saveMed: async (m: Medication) => { await put('meds', m); await reload() },
    deleteMed: async (id: string) => { await remove('meds', id); await reload() },
    setLog: async (l: DoseLog) => { await put('logs', l); await reload() },
    clearLog: async (id: string) => { await remove('logs', id); await reload() },
    addMeal: async (m: Meal) => { await put('meals', m); await reload() },
    deleteMeal: async (id: string) => { await remove('meals', id); await reload() },
  }
}
export type Data = ReturnType<typeof useData>

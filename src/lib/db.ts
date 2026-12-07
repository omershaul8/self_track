import { openDB, type DBSchema } from 'idb'
import type { DoseLog, Meal, Medication } from './types'

interface Schema extends DBSchema {
  meds: { key: string; value: Medication }
  logs: { key: string; value: DoseLog }
  meals: { key: string; value: Meal }
}

const dbp = openDB<Schema>('self_track', 1, {
  upgrade(db) {
    db.createObjectStore('meds', { keyPath: 'id' })
    db.createObjectStore('logs', { keyPath: 'id' })
    db.createObjectStore('meals', { keyPath: 'id' })
  },
})

export type Store = 'meds' | 'logs' | 'meals'
export const getAll = async <S extends Store>(s: S) => (await dbp).getAll(s)
export const put = async <S extends Store>(s: S, v: Schema[S]['value']) => { await (await dbp).put(s, v) }
export const remove = async (s: Store, id: string) => { await (await dbp).delete(s, id) }

export interface Backup { version: 1; meds: Medication[]; logs: DoseLog[]; meals: Meal[] }

export async function exportAll(): Promise<Backup> {
  return { version: 1, meds: await getAll('meds'), logs: await getAll('logs'), meals: await getAll('meals') }
}

export async function importAll(b: Backup) {
  if (b?.version !== 1 || !Array.isArray(b.meds) || !Array.isArray(b.logs) || !Array.isArray(b.meals)) {
    throw new Error('Not a valid self_track backup')
  }
  const db = await dbp
  const tx = db.transaction(['meds', 'logs', 'meals'], 'readwrite')
  for (const s of ['meds', 'logs', 'meals'] as const) await tx.objectStore(s).clear()
  b.meds.forEach((v) => tx.objectStore('meds').put(v))
  b.logs.forEach((v) => tx.objectStore('logs').put(v))
  b.meals.forEach((v) => tx.objectStore('meals').put(v))
  await tx.done
}

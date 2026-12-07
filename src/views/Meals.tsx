import type { Data } from '../lib/useData'
import type { MealType } from '../lib/types'
import { toDateStr } from '../lib/schedule'
import { useNow } from '../lib/useNow'

const TYPES: { type: MealType; label: string }[] = [
  { type: 'breakfast', label: '🍳 Breakfast' },
  { type: 'lunch', label: '🥪 Lunch' },
  { type: 'dinner', label: '🍝 Dinner' },
  { type: 'snack', label: '🍎 Snack' },
]

export function Meals({ data }: { data: Data }) {
  const date = toDateStr(useNow())
  const today = data.meals.filter((m) => m.date === date).sort((a, b) => a.at.localeCompare(b.at))
  const add = (type: MealType) => data.addMeal({ id: crypto.randomUUID(), date, type, at: new Date().toISOString() })
  return (
    <section>
      <h1>Meals</h1>
      <p className="muted">Tap when a meal happened.</p>
      <div className="grid">
        {TYPES.map((t) => <button key={t.type} className="primary big" onClick={() => add(t.type)}>{t.label}</button>)}
      </div>
      <h2>Today</h2>
      {today.length === 0 && <p className="empty">Nothing logged yet.</p>}
      <ul className="list">
        {today.map((m) => (
          <li key={m.id} className="card row">
            <span>{TYPES.find((t) => t.type === m.type)?.label} · {new Date(m.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
            <button className="link" onClick={() => data.deleteMeal(m.id)}>Remove</button>
          </li>
        ))}
      </ul>
    </section>
  )
}

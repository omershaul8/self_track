import { useState } from 'react'
import type { Data } from '../lib/useData'
import type { Medication } from '../lib/types'
import { DEFAULT_REFILL_DAYS, formatTime, toDateStr } from '../lib/schedule'
import { buildIcs } from '../lib/ics'
import { download } from '../lib/download'

const DAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const blank = (): Medication => ({
  id: crypto.randomUUID(), name: '', dose: '', notes: '',
  times: ['08:00'], days: [0, 1, 2, 3, 4, 5, 6], startDate: toDateStr(new Date()),
})

export function Meds({ data }: { data: Data }) {
  const [editing, setEditing] = useState<Medication | null>(null)
  if (editing) return <Editor med={editing} onCancel={() => setEditing(null)}
    onSave={async (m) => { await data.saveMed(m); setEditing(null) }}
    onDelete={data.meds.some((m) => m.id === editing.id) ? async () => {
      if (confirm(`Delete ${editing.name || 'this medication'}?`)) { await data.deleteMed(editing.id); setEditing(null) }
    } : undefined} />

  return (
    <section>
      <h1>Medications</h1>
      <ul className="list">
        {data.meds.map((m) => (
          <li key={m.id} className="card" onClick={() => setEditing(m)}>
            <strong>{m.name}</strong> <span className="muted">{m.dose}</span>
            <div className="muted small">
              {m.times.map(formatTime).join(', ')} · {m.intervalDays && m.intervalDays > 1 ? `every ${m.intervalDays} days` : m.days.length === 7 ? 'daily' : m.days.map((d) => DAY[d]).join(' ')}
            </div>
            {m.pillsLeft !== undefined && <div className="muted small">💊 {m.pillsLeft} left</div>}
          </li>
        ))}
      </ul>
      {data.meds.length === 0 && <p className="empty">No medications yet.</p>}
      <button className="primary wide" onClick={() => setEditing(blank())}>+ Add medication</button>
      {data.meds.length > 0 && (
        <div className="card">
          <strong>Phone reminders</strong>
          <p className="muted small">
            iPhone can't alert from a web app that's closed. Download this calendar file and open it to add
            recurring events with alarms to her Calendar — those alerts are reliable.
          </p>
          <button onClick={() => download('self_track-reminders.ics', buildIcs(data.meds), 'text/calendar')}>
            Add reminders to Calendar
          </button>
          {typeof Notification !== 'undefined' && Notification.permission === 'default' && (
            <button onClick={() => Notification.requestPermission()}>Also alert while the app is open</button>
          )}
        </div>
      )}
    </section>
  )
}

function Editor({ med, onSave, onCancel, onDelete }: {
  med: Medication; onSave: (m: Medication) => void; onCancel: () => void; onDelete?: () => void
}) {
  const [m, setM] = useState(med)
  const set = <K extends keyof Medication>(k: K, v: Medication[K]) => setM({ ...m, [k]: v })
  const interval = m.intervalDays !== undefined
  const valid = m.name.trim() && m.times.length > 0 && m.times.every(Boolean) && (interval ? m.intervalDays! >= 2 : m.days.length > 0) &&
    (!m.endDate || m.endDate >= m.startDate)
  return (
    <section>
      <h1>{onDelete ? 'Edit' : 'New'} medication</h1>
      <label>Name<input value={m.name} onChange={(e) => set('name', e.target.value)} /></label>
      <label>Dose<input value={m.dose} placeholder="e.g. 10 mg" onChange={(e) => set('dose', e.target.value)} /></label>
      <label>Notes<input value={m.notes} placeholder="e.g. with water" onChange={(e) => set('notes', e.target.value)} /></label>
      <fieldset>
        <legend>Times</legend>
        {m.times.map((t, i) => (
          <div className="row" key={i}>
            <input type="time" value={t} onChange={(e) => set('times', m.times.map((x, j) => (j === i ? e.target.value : x)))} />
            {m.times.length > 1 && <button onClick={() => set('times', m.times.filter((_, j) => j !== i))}>Remove</button>}
          </div>
        ))}
        <button onClick={() => set('times', [...m.times, '12:00'])}>+ Add time</button>
      </fieldset>
      <fieldset>
        <legend>Repeat</legend>
        <div className="days">
          <button className={!interval ? 'primary' : ''} onClick={() => set('intervalDays', undefined)}>On weekdays</button>
          <button className={interval ? 'primary' : ''} onClick={() => set('intervalDays', m.intervalDays ?? 2)}>Every X days</button>
        </div>
        {interval ? (
          <label>Every how many days?
            <input type="number" inputMode="numeric" min="2" value={m.intervalDays}
              onChange={(e) => set('intervalDays', Math.max(2, Math.floor(Number(e.target.value) || 2)))} />
            <span className="small">Counted from the start date below, so the first dose is on the start date.</span>
          </label>
        ) : (
          <div className="days">
            {DAY.map((l, d) => (
              <button key={d} className={m.days.includes(d) ? 'primary' : ''}
                onClick={() => set('days', m.days.includes(d) ? m.days.filter((x) => x !== d) : [...m.days, d].sort())}>{l}</button>
            ))}
          </div>
        )}
      </fieldset>
      <fieldset>
        <legend>Supply (optional)</legend>
        <label>Pills on hand
          <input type="number" inputMode="numeric" min="0" value={m.pillsLeft ?? ''} placeholder="Leave empty to skip"
            onChange={(e) => set('pillsLeft', e.target.value === '' ? undefined : Math.max(0, Math.floor(Number(e.target.value))))} />
        </label>
        {m.pillsLeft !== undefined && (<>
          <label>Pills per dose
            <input type="number" inputMode="numeric" min="1" value={m.pillsPerDose ?? 1}
              onChange={(e) => set('pillsPerDose', Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
          </label>
          <label>Warn me when this many days are left
            <input type="number" inputMode="numeric" min="1" value={m.refillDays ?? DEFAULT_REFILL_DAYS}
              onChange={(e) => set('refillDays', Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
          </label>
        </>)}
      </fieldset>
      <label>Start<input type="date" value={m.startDate} onChange={(e) => set('startDate', e.target.value)} /></label>
      <label>End (optional)<input type="date" value={m.endDate ?? ''} onChange={(e) => set('endDate', e.target.value || undefined)} /></label>
      <div className="actions">
        <button className="primary" disabled={!valid} onClick={() => onSave({ ...m, name: m.name.trim(), times: [...new Set(m.times)].sort() })}>Save</button>
        <button onClick={onCancel}>Cancel</button>
      </div>
      {onDelete && <button className="danger wide" onClick={onDelete}>Delete</button>}
    </section>
  )
}

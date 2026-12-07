import { useEffect, useRef } from 'react'
import type { Data } from '../lib/useData'
import { dosesFor, formatTime, isOverdue, supplyFor, toDateStr } from '../lib/schedule'
import { useNow } from '../lib/useNow'
import { notify } from '../lib/notify'

export function Today({ data }: { data: Data }) {
  const now = useNow()
  const date = toDateStr(now)
  const doses = dosesFor(data.meds, data.logs, date)
  const overdue = doses.filter((d) => isOverdue(d, now))
  const notified = useRef(new Set<string>())

  const low = data.meds.flatMap((med) => {
    const pending = doses.filter((d) => d.med.id === med.id && !d.log).length
    const s = supplyFor(med, date, pending)
    return s?.low ? [{ med, s }] : []
  })

  // Best-effort notification while the app is open (iOS cannot do this when closed).
  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    for (const d of overdue) {
      if (notified.current.has(d.id)) continue
      notified.current.add(d.id)
      void notify(`💊 ${d.med.name}`, `${d.med.dose} · due ${formatTime(d.time)}`)
    }
  }, [overdue])

  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    for (const { med, s } of low) {
      const key = `low|${med.id}|${date}`
      if (notified.current.has(key)) continue
      notified.current.add(key)
      void notify(`Running low: ${med.name}`, `${med.pillsLeft} left · about ${s.daysLeft} day${s.daysLeft === 1 ? '' : 's'}`)
    }
  }, [low, date])

  const refilled = async (id: string) => {
    const med = data.meds.find((m) => m.id === id)
    const n = Math.floor(Number(prompt('How many pills did you add?')))
    if (med && n > 0) await data.saveMed({ ...med, pillsLeft: (med.pillsLeft ?? 0) + n })
  }

  const mark = (id: string, medId: string, time: string, status: 'taken' | 'skipped') =>
    data.setLog({ id, medId, date, time, status, at: new Date().toISOString() })

  return (
    <section>
      <h1>Today</h1>
      <p className="muted">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      {overdue.length > 0 && <div className="banner">{overdue.length} dose{overdue.length > 1 ? 's' : ''} due now</div>}
      {low.map(({ med, s }) => (
        <div key={med.id} className="banner warn">
          <div className="row">
            <span>
              <strong>{med.name}</strong>: {med.pillsLeft} left
              {s.daysLeft === 0 ? ' — not enough for today' : ` — about ${s.daysLeft} day${s.daysLeft === 1 ? '' : 's'}`}
            </span>
            <button onClick={() => refilled(med.id)}>Refilled</button>
          </div>
        </div>
      ))}
      {doses.length === 0 && <p className="empty">No medications scheduled today.</p>}
      <ul className="list">
        {doses.map((d) => {
          const late = isOverdue(d, now)
          return (
            <li key={d.id} className={`card ${d.log ? 'done' : ''} ${late ? 'late' : ''}`}>
              <div className="row">
                <div>
                  <strong>{d.med.name}</strong>
                  <div className="muted">{d.med.dose} · {formatTime(d.time)}</div>
                  {d.med.notes && <div className="muted small">{d.med.notes}</div>}
                </div>
                {d.log && (
                  <button className="link" onClick={() => data.clearLog(d.id)}>
                    {d.log.status === 'taken' ? '✓ Taken' : 'Skipped'} · undo
                  </button>
                )}
              </div>
              {!d.log && (
                <div className="actions">
                  <button className="primary" onClick={() => mark(d.id, d.med.id, d.time, 'taken')}>Taken</button>
                  <button onClick={() => mark(d.id, d.med.id, d.time, 'skipped')}>Skip</button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

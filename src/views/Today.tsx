import { useEffect, useRef } from 'react'
import type { Data } from '../lib/useData'
import { dosesFor, formatTime, isOverdue, toDateStr } from '../lib/schedule'
import { useNow } from '../lib/useNow'

export function Today({ data }: { data: Data }) {
  const now = useNow()
  const date = toDateStr(now)
  const doses = dosesFor(data.meds, data.logs, date)
  const overdue = doses.filter((d) => isOverdue(d, now))
  const notified = useRef(new Set<string>())

  // Best-effort notification while the app is open (iOS cannot do this when closed).
  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    for (const d of overdue) {
      if (notified.current.has(d.id)) continue
      notified.current.add(d.id)
      new Notification(`💊 ${d.med.name}`, { body: `${d.med.dose} · due ${formatTime(d.time)}` })
    }
  }, [overdue])

  const mark = (id: string, medId: string, time: string, status: 'taken' | 'skipped') =>
    data.setLog({ id, medId, date, time, status, at: new Date().toISOString() })

  return (
    <section>
      <h1>Today</h1>
      <p className="muted">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      {overdue.length > 0 && <div className="banner">{overdue.length} dose{overdue.length > 1 ? 's' : ''} due now</div>}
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

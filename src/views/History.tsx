import { useRef, useState } from 'react'
import type { Data } from '../lib/useData'
import { addDays, dosesFor, formatTime, toDateStr } from '../lib/schedule'
import { exportAll, importAll } from '../lib/db'
import { download } from '../lib/download'
import { useNow } from '../lib/useNow'

export function History({ data }: { data: Data }) {
  const today = toDateStr(useNow())
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, -i))
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')

  const restore = async (f: File) => {
    try {
      if (!confirm('Replace all current data with this backup?')) return
      await importAll(JSON.parse(await f.text()))
      await data.reload()
      setMsg('Backup restored.')
    } catch (e) { setMsg((e as Error).message) }
  }

  return (
    <section>
      <h1>History</h1>
      {days.map((date) => {
        const doses = dosesFor(data.meds, data.logs, date)
        const meals = data.meals.filter((m) => m.date === date)
        if (!doses.length && !meals.length) return null
        const taken = doses.filter((d) => d.log?.status === 'taken').length
        return (
          <div key={date} className="card">
            <strong>{new Date(date + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</strong>
            {doses.length > 0 && <span className="muted"> · {taken}/{doses.length} doses</span>}
            <ul className="plain">
              {doses.map((d) => (
                <li key={d.id}>{d.log?.status === 'taken' ? '✅' : d.log ? '⏭️' : '⬜'} {d.med.name} · {formatTime(d.time)}</li>
              ))}
              {meals.map((m) => <li key={m.id}>🍽️ {m.type}</li>)}
            </ul>
          </div>
        )
      })}
      <div className="card">
        <strong>Backup</strong>
        <p className="muted small">Data lives only on this phone. Save a backup now and then.</p>
        <button onClick={async () => download(`self_track-backup-${today}.json`, JSON.stringify(await exportAll()), 'application/json')}>Export</button>
        <button onClick={() => file.current?.click()}>Import</button>
        <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
        {msg && <p className="small">{msg}</p>}
      </div>
    </section>
  )
}

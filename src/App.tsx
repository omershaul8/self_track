import { useState } from 'react'
import { useData } from './lib/useData'
import { Today } from './views/Today'
import { Meds } from './views/Meds'
import { Meals } from './views/Meals'
import { History } from './views/History'

const TABS = [
  { id: 'today', label: 'Today', icon: '📅' },
  { id: 'meds', label: 'Meds', icon: '💊' },
  { id: 'meals', label: 'Meals', icon: '🍽️' },
  { id: 'history', label: 'History', icon: '🗒️' },
] as const

export default function App() {
  const data = useData()
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('today')
  if (!data.ready) return null
  return (
    <>
      <main>
        {tab === 'today' && <Today data={data} />}
        {tab === 'meds' && <Meds data={data} />}
        {tab === 'meals' && <Meals data={data} />}
        {tab === 'history' && <History data={data} />}
      </main>
      <nav>
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <span>{t.icon}</span>{t.label}
          </button>
        ))}
      </nav>
    </>
  )
}

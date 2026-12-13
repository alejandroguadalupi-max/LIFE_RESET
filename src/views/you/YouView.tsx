import { useState } from 'react'
import { BookHeart, Medal, TrendingUp } from 'lucide-react'
import { PageTitle } from '../../components/Card'
import { Segmented } from '../../components/ui'
import { AchievementsPanel } from './AchievementsPanel'
import { JournalPanel } from './JournalPanel'
import { ProgressPanel } from './ProgressPanel'

export function YouView() {
  const [tab, setTab] = useState<'progress' | 'badges' | 'journal'>('progress')
  return (
    <>
      <PageTitle title="Tú" subtitle="Tu progreso, tus logros y tu diario." />
      <div className="mb-4 max-w-md">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'progress', label: <><TrendingUp size={15} /> Progreso</> },
            { value: 'badges', label: <><Medal size={15} /> Logros</> },
            { value: 'journal', label: <><BookHeart size={15} /> Diario</> },
          ]}
        />
      </div>
      {tab === 'progress' ? <ProgressPanel /> : tab === 'badges' ? <AchievementsPanel /> : <JournalPanel />}
    </>
  )
}

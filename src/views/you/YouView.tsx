import { useState } from 'react'
import { Medal, TrendingUp } from 'lucide-react'
import { PageTitle } from '../../components/Card'
import { Segmented } from '../../components/ui'
import { AchievementsPanel } from './AchievementsPanel'
import { ProgressPanel } from './ProgressPanel'

export function YouView() {
  const [tab, setTab] = useState<'progress' | 'badges'>('progress')
  return (
    <>
      <PageTitle title="Tú" subtitle="Tu progreso y tus logros. Mira hasta dónde has llegado." />
      <div className="mb-4 max-w-md">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'progress', label: <><TrendingUp size={15} /> Progreso</> },
            { value: 'badges', label: <><Medal size={15} /> Logros</> },
          ]}
        />
      </div>
      {tab === 'progress' ? <ProgressPanel /> : <AchievementsPanel />}
    </>
  )
}

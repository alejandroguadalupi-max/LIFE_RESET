import { useState } from 'react'
import { BookHeart, TrendingUp } from 'lucide-react'
import { PageTitle } from '../../components/Card'
import { Segmented } from '../../components/ui'
import { JournalPanel } from './JournalPanel'
import { ProgressPanel } from './ProgressPanel'

export function YouView() {
  const [tab, setTab] = useState<'progress' | 'journal'>('progress')
  return (
    <>
      <PageTitle title="Tú" subtitle="Tu progreso y tu diario, en un solo lugar." />
      <div className="mb-4 max-w-sm">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'progress', label: <><TrendingUp size={15} /> Progreso</> },
            { value: 'journal', label: <><BookHeart size={15} /> Diario</> },
          ]}
        />
      </div>
      {tab === 'progress' ? <ProgressPanel /> : <JournalPanel />}
    </>
  )
}

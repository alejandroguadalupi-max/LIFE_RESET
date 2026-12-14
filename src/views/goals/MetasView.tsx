import { useState } from 'react'
import { CalendarDays, Target } from 'lucide-react'
import { PageTitle } from '../../components/Card'
import { Segmented } from '../../components/ui'
import { EventsPanel } from './EventsPanel'
import { GoalsPanel } from './GoalsPanel'

type Section = 'goals' | 'dates'

/** Metas: lo que quieres conseguir (y qué haces para acercarte) · fechas importantes. */
export function MetasView() {
  const [section, setSection] = useState<Section>('goals')
  return (
    <>
      <PageTitle title={section === 'goals' ? 'Metas' : 'Calendario'} />
      <div className="mb-4 max-w-md">
        <Segmented
          value={section}
          onChange={setSection}
          options={[
            { value: 'goals', label: <><Target size={15} /> Mis metas</> },
            { value: 'dates', label: <><CalendarDays size={15} /> Calendario</> },
          ]}
        />
      </div>
      {section === 'goals' ? <GoalsPanel /> : <EventsPanel />}
    </>
  )
}

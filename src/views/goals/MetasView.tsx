import { useState } from 'react'
import { CalendarHeart, PiggyBank, Target } from 'lucide-react'
import { PageTitle } from '../../components/Card'
import { Segmented } from '../../components/ui'
import { MoneyPanel } from '../finance/MoneyPanel'
import { EventsPanel } from './EventsPanel'
import { GoalsView } from './GoalsView'

export type MetasSection = 'goals' | 'money' | 'dates'

/** Metas: propósitos y metas de vida · dinero · fechas importantes. */
export function MetasView({ initial = 'goals' }: { initial?: MetasSection }) {
  const [section, setSection] = useState<MetasSection>(initial)
  const header = (
    <div className="mb-4 max-w-md">
      <Segmented
        value={section}
        onChange={setSection}
        options={[
          { value: 'goals', label: <><Target size={15} /> Propósitos</> },
          { value: 'money', label: <><PiggyBank size={15} /> Dinero</> },
          { value: 'dates', label: <><CalendarHeart size={15} /> Fechas</> },
        ]}
      />
    </div>
  )
  if (section === 'goals') return <GoalsView header={header} />
  return (
    <>
      <PageTitle
        title={section === 'money' ? 'Dinero' : 'Fechas'}
        subtitle={section === 'money' ? 'Ahorra para lo que te ilusiona y frena los caprichos.' : 'Lo que viene. Te avisaremos cuando falte una semana.'}
      />
      {header}
      {section === 'money' ? <MoneyPanel /> : <EventsPanel />}
    </>
  )
}

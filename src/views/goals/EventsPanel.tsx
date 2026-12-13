import { useState } from 'react'
import { CalendarHeart, Plus } from 'lucide-react'
import { Card } from '../../components/Card'
import { Button } from '../../components/ui'
import { formatShort } from '../../lib/date'
import { upcomingEvents, yearsOn } from '../../lib/review'
import type { LifeEvent } from '../../lib/types'
import { useApp } from '../../state/AppContext'
import { EventSheet } from '../today/Wellbeing'

export function EventsPanel() {
  const { data, today } = useApp()
  const [sheet, setSheet] = useState<{ event: LifeEvent | null } | null>(null)
  const list = upcomingEvents(data, today)

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Button className="w-full" onClick={() => setSheet({ event: null })}>
        <Plus size={18} /> Añadir fecha importante
      </Button>
      {list.length === 0 ? (
        <Card>
          <div className="py-6 text-center">
            <CalendarHeart className="mx-auto text-lavender" size={30} />
            <p className="mt-2 text-[15px] font-bold text-ink">Nada en el horizonte</p>
            <p className="mt-1 text-[13px] text-muted">Cumpleaños, viajes, exámenes, aniversarios… Añádelos y te avisaremos cuando quede una semana.</p>
          </div>
        </Card>
      ) : (
        <ul className="space-y-2.5">
          {list.map(({ event, next, daysLeft }) => {
            const years = event.yearly ? yearsOn(event, next) : 0
            const soon = daysLeft <= 7
            return (
              <li key={event.id}>
                <button
                  onClick={() => setSheet({ event })}
                  className={`card-shadow flex w-full animate-fade-up items-center gap-3 rounded-[24px] border bg-surface p-3.5 text-left transition hover:border-lavender/40 ${soon ? 'border-lavender/40' : 'border-black/[0.04]'}`}
                >
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl ${soon ? 'bg-lilac' : 'bg-cream'}`}>{event.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold text-ink">{event.title}</span>
                    <span className="block text-[12px] text-muted">
                      {formatShort(next)}
                      {event.yearly && ' · cada año'}
                      {years > 0 && ` · cumple ${years}`}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    {daysLeft === 0 ? (
                      <span className="rounded-full bg-lavender px-3 py-1 text-[12px] font-extrabold text-white">¡HOY!</span>
                    ) : (
                      <>
                        <span className={`block text-[24px] font-extrabold leading-none tabular-nums ${soon ? 'text-lavender-dark' : 'text-ink'}`}>{daysLeft}</span>
                        <span className="text-[11px] font-semibold text-muted">{daysLeft === 1 ? 'día' : 'días'}</span>
                      </>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <EventSheet state={sheet} onClose={() => setSheet(null)} />
    </div>
  )
}

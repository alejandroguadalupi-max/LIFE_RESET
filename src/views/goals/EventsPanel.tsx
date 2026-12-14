import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Card } from '../../components/Card'
import { Button } from '../../components/ui'
import { addMonths, daysInMonth, dow, formatDay, formatMonth, formatShort, monthOf, WEEKDAY_LETTERS } from '../../lib/date'
import { eventsOn, upcomingEvents, yearsOn } from '../../lib/review'
import type { DateKey } from '../../lib/types'
import { useApp } from '../../state/AppContext'
import { EventSheet, type EventSheetState } from './EventSheet'

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** Calendario del mes con las fechas anotadas + lo que viene. */
export function EventsPanel() {
  const { data, today } = useApp()
  const [sheet, setSheet] = useState<EventSheetState>(null)
  const [month, setMonth] = useState(monthOf(today))
  const [selected, setSelected] = useState<DateKey>(today)
  const days = daysInMonth(month)
  const lead = dow(days[0])
  const dayEvents = eventsOn(data, selected)
  // Solo lo de esta semana: lo demás se ve en el calendario.
  const list = upcomingEvents(data, today).filter((x) => x.daysLeft <= 7)
  const later = upcomingEvents(data, today).length - list.length

  return (
    <div className="mx-auto grid max-w-4xl gap-4 lg:grid-cols-[1.2fr_1fr] lg:items-start">
      <Card className="!p-4">
        <div className="mb-3 flex items-center justify-between">
          <button onClick={() => setMonth(addMonths(month, -1))} aria-label="Mes anterior" className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-cream">
            <ChevronLeft size={18} />
          </button>
          <p className="text-[16px] font-extrabold text-ink">{cap(formatMonth(month))}</p>
          <button onClick={() => setMonth(addMonths(month, 1))} aria-label="Mes siguiente" className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-cream">
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_LETTERS.map((l) => (
            <p key={l} className="pb-1 text-center text-[11px] font-bold text-muted">
              {l}
            </p>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <span key={`e${i}`} />
          ))}
          {days.map((d) => {
            const ev = eventsOn(data, d)
            const isSel = d === selected
            const isToday = d === today
            return (
              <button
                key={d}
                onClick={() => setSelected(d)}
                aria-label={`${formatDay(d, today)}${ev.length ? `: ${ev.map((e) => e.title).join(', ')}` : ''}`}
                aria-pressed={isSel}
                className={`flex aspect-square flex-col items-center justify-start rounded-xl pt-1 text-[12px] font-bold transition ${
                  isSel ? 'bg-lavender text-white' : ev.length ? 'bg-lilac text-ink hover:bg-lilac/70' : 'text-ink hover:bg-cream'
                } ${isToday && !isSel ? 'ring-2 ring-lavender' : ''} ${d < today && !isSel ? 'opacity-60' : ''}`}
              >
                <span className="tabular-nums">{Number(d.slice(8))}</span>
                {ev.length > 0 && <span className="mt-0.5 text-[13px] leading-none">{ev[0].emoji}{ev.length > 1 && <span className="text-[9px] align-top">+{ev.length - 1}</span>}</span>}
              </button>
            )
          })}
        </div>

        <div className="mt-4 border-t border-black/[0.06] pt-3">
          <p className="text-[14px] font-bold text-ink">{cap(formatDay(selected, today))}</p>
          {dayEvents.length === 0 ? (
            <p className="mt-1 text-[13px] text-muted">Nada anotado este día.</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {dayEvents.map((e) => {
                const years = e.yearly ? yearsOn(e, selected) : 0
                return (
                  <li key={e.id}>
                    <button onClick={() => setSheet({ event: e })} className="flex w-full items-center gap-3 rounded-2xl bg-cream px-3 py-2.5 text-left transition hover:bg-lilac/60">
                      <span className="text-[22px]">{e.emoji}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-bold text-ink">{e.title}</span>
                        {(e.yearly || years > 0) && <span className="block text-[12px] text-muted">{years > 0 ? `Cumple ${years}` : 'Cada año'}</span>}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <Button variant="ghost" className="mt-3 h-11 w-full text-[14px]" onClick={() => setSheet({ event: null, date: selected })}>
            <Plus size={16} /> Anotar algo este día
          </Button>
        </div>
      </Card>

      <Card title="Esta semana">
        {list.length === 0 ? (
          <p className="text-[13px] text-muted">
            {data.events.length
              ? 'Nada en los próximos 7 días. Lo que está más lejos lo tienes marcado en el calendario.'
              : 'Cumpleaños, viajes, exámenes… Anótalos en el calendario. Aparecerán aquí y en Hoy cuando quede una semana o menos.'}
          </p>
        ) : (
          <ul className="-mx-1 space-y-1">
            {list.map(({ event, next, daysLeft }) => (
              <li key={event.id}>
                <button
                  onClick={() => {
                    setMonth(monthOf(next))
                    setSelected(next)
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-cream"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cream text-xl">{event.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-ink">{event.title}</span>
                    <span className="block text-[12px] text-muted">{formatShort(next)}</span>
                  </span>
                  <span className={`shrink-0 text-[13px] font-bold ${daysLeft <= 5 ? 'text-lavender-dark' : 'text-muted'}`}>
                    {daysLeft === 0 ? 'Hoy' : daysLeft === 1 ? 'Mañana' : `${daysLeft} días`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {list.length > 0 && later > 0 && (
          <p className="mt-2 px-1 text-[12px] text-muted">
            Y {later} {later === 1 ? 'fecha más adelante' : 'fechas más adelante'}, en el calendario.
          </p>
        )}
      </Card>
      <EventSheet state={sheet} onClose={() => setSheet(null)} />
    </div>
  )
}

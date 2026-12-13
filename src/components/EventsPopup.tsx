import { useEffect, useState } from 'react'
import { BellRing } from 'lucide-react'
import { formatShort } from '../lib/date'
import { addToCalendar } from '../lib/ics'
import { upcomingEvents, yearsOn } from '../lib/review'
import { useApp } from '../state/AppContext'
import { useCelebrate } from './Confetti'
import { Button, Modal } from './ui'

const SEEN_KEY = 'life-reset:events-seen'

/** Al abrir la app: aviso de las fechas importantes que caen en 7 días o menos (una vez al día). */
export function EventsPopup() {
  const { data, today } = useApp()
  const celebrate = useCelebrate()
  const [ids, setIds] = useState<string[] | null>(null)

  useEffect(() => {
    if (!data.onboarded) return
    let seen: { day?: string; ids?: string[] } = {}
    try {
      seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}')
    } catch {
      /* ignorar */
    }
    const already = seen.day === today ? (seen.ids ?? []) : []
    const soon = upcomingEvents(data, today).filter((x) => x.daysLeft <= 7 && !already.includes(x.event.id))
    if (!soon.length) return
    const t = window.setTimeout(() => {
      setIds(soon.map((x) => x.event.id))
      if (soon.some((x) => x.daysLeft === 0)) celebrate()
      localStorage.setItem(SEEN_KEY, JSON.stringify({ day: today, ids: [...already, ...soon.map((x) => x.event.id)] }))
    }, 900)
    return () => window.clearTimeout(t)
  }, [data.onboarded, data.events, today]) // eslint-disable-line react-hooks/exhaustive-deps

  const items = ids ? upcomingEvents(data, today).filter((x) => ids.includes(x.event.id)) : []
  const close = () => setIds(null)

  return (
    <Modal open={items.length > 0} onClose={close}>
      <div className="-mt-2 text-center">
        <p className="text-[11px] font-bold tracking-[0.2em] text-lavender">SE ACERCA</p>
        <h2 className="mt-1 text-[22px] font-extrabold text-ink">{items.length === 1 ? 'No te olvides' : 'Tienes fechas cerca'}</h2>
      </div>
      <ul className="mt-5 space-y-2.5">
        {items.map(({ event, next, daysLeft }) => {
          const years = event.yearly ? yearsOn(event, next) : 0
          return (
            <li key={event.id} className="flex items-center gap-3 rounded-[22px] bg-gradient-to-r from-lilac to-cream p-3.5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-surface text-[30px]">{event.emoji}</span>
              <div className="min-w-0 flex-1 text-left">
                <p className="truncate text-[16px] font-bold text-ink">{event.title}</p>
                <p className="text-[12px] text-muted">
                  {formatShort(next)}
                  {years > 0 && ` · cumple ${years}`}
                </p>
              </div>
              <div className="shrink-0 text-right">
                {daysLeft === 0 ? (
                  <span className="text-[18px] font-extrabold text-lavender-dark">¡Hoy!</span>
                ) : (
                  <>
                    <p className="text-[30px] font-extrabold leading-none tabular-nums text-lavender-dark">{daysLeft}</p>
                    <p className="text-[11px] font-semibold text-muted">{daysLeft === 1 ? 'día' : 'días'}</p>
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <Button className="mt-5 w-full" onClick={close}>
        ¡Gracias por avisar!
      </Button>
      <button
        onClick={() => {
          addToCalendar(items.map((x) => x.event))
          close()
        }}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 text-[13px] font-bold text-lavender-dark transition hover:bg-lilac/50"
      >
        <BellRing size={15} /> Avisarme también en el móvil
      </button>
    </Modal>
  )
}

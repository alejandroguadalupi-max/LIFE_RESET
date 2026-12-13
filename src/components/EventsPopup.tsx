import { useEffect, useState } from 'react'
import { BellOff, BellRing } from 'lucide-react'
import { formatShort } from '../lib/date'
import { addToCalendar } from '../lib/ics'
import { upcomingEvents, yearsOn } from '../lib/review'
import { useApp } from '../state/AppContext'
import { useCelebrate } from './Confetti'
import { Button, Modal } from './ui'

const SNOOZE_KEY = 'life-reset:events-snooze'
/** id → fecha de la ocurrencia silenciada. Con "!" al final: silenciada también el mismo día. */
type Snooze = Record<string, string>

const readSnooze = (): Snooze => {
  try {
    return JSON.parse(localStorage.getItem(SNOOZE_KEY) || '{}')
  } catch {
    return {}
  }
}

const isSnoozed = (sn: Snooze, id: string, next: string, daysLeft: number) =>
  sn[id] === `${next}!` || (daysLeft > 0 && sn[id] === next)

/**
 * Cada vez que se abre la web: aviso de las fechas que caen en 5 días o menos.
 * Cada fecha se puede silenciar; entonces no vuelve a avisar hasta el mismo día.
 */
export function EventsPopup() {
  const { data, today } = useApp()
  const celebrate = useCelebrate()
  const [open, setOpen] = useState(false)
  const [snooze, setSnooze] = useState<Snooze>(readSnooze)

  const items = upcomingEvents(data, today).filter((x) => x.daysLeft <= 5 && !isSnoozed(snooze, x.event.id, x.next, x.daysLeft))
  const hasItems = items.length > 0

  useEffect(() => {
    if (!data.onboarded || !hasItems) return
    const t = window.setTimeout(() => {
      setOpen(true)
      if (items.some((x) => x.daysLeft === 0)) celebrate()
    }, 900)
    return () => window.clearTimeout(t)
  }, [data.onboarded, today]) // eslint-disable-line react-hooks/exhaustive-deps

  const mute = (id: string, next: string, daysLeft: number) => {
    const sn = { ...readSnooze(), [id]: daysLeft === 0 ? `${next}!` : next }
    // limpiar silencios de fechas que ya pasaron
    for (const k of Object.keys(sn)) if (sn[k].slice(0, 10) < today) delete sn[k]
    localStorage.setItem(SNOOZE_KEY, JSON.stringify(sn))
    setSnooze(sn)
  }
  const close = () => setOpen(false)

  return (
    <Modal open={open && hasItems} onClose={close}>
      <div className="-mt-2 text-center">
        <p className="text-[11px] font-bold tracking-[0.2em] text-lavender">SE ACERCA</p>
        <h2 className="mt-1 text-[22px] font-extrabold text-ink">{items.length === 1 ? 'No te olvides' : 'Tienes fechas cerca'}</h2>
      </div>
      <ul className="mt-5 space-y-2.5">
        {items.map(({ event, next, daysLeft }) => {
          const years = event.yearly ? yearsOn(event, next) : 0
          return (
            <li key={event.id} className="flex flex-wrap items-center gap-3 rounded-[22px] bg-gradient-to-r from-lilac to-cream p-3.5">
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
              <button
                onClick={() => mute(event.id, next, daysLeft)}
                className="basis-full rounded-xl bg-surface/70 py-2 text-[12px] font-semibold text-muted transition hover:text-ink"
              >
                <BellOff size={13} className="mr-1 inline -mt-0.5" />
                {daysLeft === 0 ? 'Ya lo sé, no avisar más hoy' : 'No avisar más hasta el día'}
              </button>
            </li>
          )
        })}
      </ul>
      <Button className="mt-5 w-full" onClick={close}>
        Entendido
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

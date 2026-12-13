import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarHeart, Compass, Minus, Moon, Plus, Trash2, Wind, X } from 'lucide-react'
import { Card, LinkButton, Pill } from '../../components/Card'
import { useCelebrate } from '../../components/Confetti'
import { AddInput } from '../../components/AddInput'
import { CheckCircle } from '../../components/ItemRow'
import { Button, inputCls, Label, Modal, useConfirm, useToast } from '../../components/ui'
import { formatShort } from '../../lib/date'
import { MAX_INTENTIONS } from '../../lib/logic'
import { sleepAverage, upcomingEvents, yearsOn } from '../../lib/review'
import type { LifeEvent } from '../../lib/types'
import { useApp } from '../../state/AppContext'

/* ---------- Propósitos del día ---------- */

const INTENTION_IDEAS = ['Estar presente en la comida', 'Terminar lo más importante antes de las 12', 'Llamar a alguien que quiero', 'Caminar 20 minutos', 'Acostarme antes de las 23:30', 'Decir que no a una distracción']

export function IntentionsCard() {
  const { data, today, actions } = useApp()
  const celebrate = useCelebrate()
  const toast = useToast()
  const list = data.intentions[today] ?? []
  const done = list.filter((i) => i.done).length
  const idea = INTENTION_IDEAS[Number(today.slice(-2)) % INTENTION_IDEAS.length]

  const toggle = (id: string, wasDone: boolean) => {
    actions.toggleIntention(id)
    if (!wasDone && done + 1 === list.length && list.length > 0) {
      celebrate()
      toast({ emoji: '🎯', message: '¡Has cumplido todos tus propósitos de hoy!' })
    }
  }

  return (
    <Card eyebrow="INTENTIONS" title="Propósitos de hoy" icon={<Compass size={19} />} right={list.length > 0 && <Pill success={done === list.length}>{done}/{list.length}</Pill>}>
      {list.length === 0 && <p className="-mt-1 mb-3 text-[13px] leading-relaxed text-muted">¿Qué haría que hoy fuera un buen día? Elige hasta 3 propósitos. Por ejemplo: <i>“{idea}”</i>.</p>}
      {list.length > 0 && (
        <ul className="-mx-2 mb-2">
          {list.map((it, i) => (
            <li key={it.id} className="group flex animate-fade-up items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-cream">
              <CheckCircle done={it.done} onClick={() => toggle(it.id, it.done)} label={`${it.done ? 'Desmarcar' : 'Cumplir'} propósito: ${it.text}`} />
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lilac text-[12px] font-extrabold text-lavender-dark">{i + 1}</span>
              <span className={`min-w-0 flex-1 text-[15px] ${it.done ? 'text-muted line-through decoration-mint/70' : 'font-medium text-ink'}`}>{it.text}</span>
              <button onClick={() => actions.deleteIntention(it.id)} title="Quitar propósito" className="rounded-full p-1.5 text-muted opacity-60 transition hover:bg-rose-50 hover:text-rose-500 hover:opacity-100">
                <X size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {list.length < MAX_INTENTIONS ? (
        <AddInput placeholder={list.length === 0 ? 'Hoy quiero…' : 'Otro propósito…'} label="Añadir propósito" maxLength={100} onAdd={actions.addIntention} />
      ) : (
        <p className="text-center text-[12px] text-muted">Tres propósitos es el número mágico. ¡A por ellos!</p>
      )}
    </Card>
  )
}

/* ---------- Sueño ---------- */

export function SleepCard() {
  const { data, today, actions } = useApp()
  const value = data.sleep[today]
  const goal = data.settings.sleepGoal
  const avg = sleepAverage(data, today)
  const set = (v: number) => actions.setSleep(Math.min(16, Math.max(0, v)))
  const ok = value !== undefined && value >= goal

  return (
    <Card
      eyebrow="SLEEP"
      title="¿Cuánto has dormido?"
      icon={<Moon size={19} />}
      right={avg !== null && <span className="text-[12px] font-semibold text-muted">media 7 días: {avg.toFixed(1).replace('.', ',')} h</span>}
    >
      {value === undefined ? (
        <div className="grid grid-cols-5 gap-2">
          {[5, 6, 7, 8, 9].map((h) => (
            <button key={h} onClick={() => set(h)} className="rounded-2xl bg-cream py-3 text-center transition hover:bg-lilac/60 active:scale-95">
              <span className="block text-lg font-extrabold leading-none text-ink">{h}</span>
              <span className="text-[11px] text-muted">horas</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <button onClick={() => set(value - 0.5)} aria-label="Media hora menos" className="grid h-10 w-10 place-items-center rounded-full bg-cream text-ink hover:bg-lilac/60">
            <Minus size={16} />
          </button>
          <div className="flex-1 text-center">
            <p className={`text-[32px] font-extrabold leading-none tabular-nums ${ok ? 'text-mint-dark' : 'text-ink'}`}>
              {String(value).replace('.', ',')}
              <span className="ml-1 text-[15px] font-bold text-muted">h</span>
            </p>
            <p className="mt-1 text-[12px] text-muted">{ok ? '¡Descanso cumplido! 😴' : `Tu objetivo: ${String(goal).replace('.', ',')} h`}</p>
          </div>
          <button onClick={() => set(value + 0.5)} aria-label="Media hora más" className="grid h-10 w-10 place-items-center rounded-full bg-lilac text-lavender-dark hover:bg-lavender/30">
            <Plus size={16} />
          </button>
        </div>
      )}
    </Card>
  )
}

/* ---------- Respiración guiada ---------- */

/** Respiración coherente: 4 s inspirar, 2 s mantener, 6 s espirar. Calma el sistema nervioso. */
const PHASES = [
  { label: 'Inspira', secs: 4, scale: 1 },
  { label: 'Mantén', secs: 2, scale: 1 },
  { label: 'Espira', secs: 6, scale: 0.55 },
] as const
const CYCLE = PHASES.reduce((s, p) => s + p.secs, 0)

export function BreathCard() {
  const { data, today, actions } = useApp()
  const [minutes, setMinutes] = useState<number | null>(null)
  const mins = data.mindful[today] ?? 0
  return (
    <Card eyebrow="BREATHE" title="Respira" icon={<Wind size={19} />} right={mins > 0 && <span className="text-[13px] font-semibold text-lavender-dark">{mins} min hoy</span>}>
      <p className="-mt-1 mb-3 text-[13px] text-muted">Un reset para tu mente. Sigue el círculo y suelta el estrés.</p>
      <div className="grid grid-cols-3 gap-2">
        {[1, 3, 5].map((m) => (
          <button key={m} onClick={() => setMinutes(m)} className="rounded-2xl bg-cream py-3 text-center transition hover:bg-lilac/60 active:scale-95" aria-label={`Respirar ${m} minutos`}>
            <span className="block text-lg font-extrabold leading-none text-ink">{m}</span>
            <span className="text-[11px] text-muted">min</span>
          </button>
        ))}
      </div>
      {minutes && (
        <BreathOverlay
          minutes={minutes}
          onFinish={(done) => {
            if (done > 0) actions.addMindful(done)
            setMinutes(null)
          }}
        />
      )}
    </Card>
  )
}

export function BreathOverlay({ minutes, onFinish }: { minutes: number; onFinish: (minutesDone: number) => void }) {
  const toast = useToast()
  const celebrate = useCelebrate()
  const start = useRef(Date.now())
  const [now, setNow] = useState(Date.now())
  const total = minutes * 60
  const elapsed = Math.min(total, (now - start.current) / 1000)
  const finished = elapsed >= total

  useEffect(() => {
    if (finished) return
    const id = window.setInterval(() => setNow(Date.now()), 100)
    return () => window.clearInterval(id)
  }, [finished])

  useEffect(() => {
    if (!finished) return
    celebrate()
    toast({ emoji: '🫧', message: `${minutes} min de calma. Bien hecho.` })
    onFinish(minutes)
  }, [finished]) // eslint-disable-line react-hooks/exhaustive-deps

  const inCycle = elapsed % CYCLE
  let acc = 0
  let phase: (typeof PHASES)[number] = PHASES[0]
  let phaseLeft = 0
  for (const p of PHASES) {
    if (inCycle < acc + p.secs) {
      phase = p
      phaseLeft = Math.ceil(acc + p.secs - inCycle)
      break
    }
    acc += p.secs
  }
  const scale = elapsed < 0.15 ? 0.55 : phase.scale // arranca pequeño para que la primera inspiración se vea crecer
  const left = Math.ceil(total - elapsed)
  const exit = () => onFinish(Math.floor(elapsed / 60))

  return createPortal(
    <div className="fixed inset-0 z-[55] flex animate-fade-in flex-col items-center justify-center bg-gradient-to-b from-lilac via-cream to-lilac px-6" role="dialog" aria-label="Respiración guiada">
      <button onClick={exit} aria-label="Salir de la respiración" className="absolute right-5 top-[max(1.25rem,env(safe-area-inset-top))] rounded-full p-2 text-muted transition hover:bg-surface">
        <X size={22} />
      </button>
      <p className="text-[11px] font-bold tracking-[0.2em] text-lavender">BREATHE</p>
      <div className="relative mt-10 grid h-72 w-72 place-items-center">
        <div
          className="absolute inset-0 rounded-full bg-gradient-to-br from-lavender-light to-accent-deep opacity-25 blur-2xl"
          style={{ transform: `scale(${scale})`, transition: `transform ${phase.secs}s ease-in-out` }}
        />
        <div
          className="absolute inset-6 rounded-full bg-gradient-to-br from-lavender-light via-lavender to-accent-deep shadow-[0_30px_80px_-20px_var(--color-lavender)]"
          style={{ transform: `scale(${scale})`, transition: `transform ${phase.label === 'Mantén' ? 0.3 : phase.secs}s ease-in-out` }}
        />
        <div className="relative text-center text-white">
          <p className="text-[28px] font-extrabold drop-shadow">{phase.label}</p>
          <p className="text-[15px] font-semibold opacity-90 tabular-nums">{phaseLeft}</p>
        </div>
      </div>
      <p className="mt-10 text-[13px] text-muted tabular-nums">
        Quedan {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </p>
    </div>,
    document.body,
  )
}

/* ---------- Fechas importantes ---------- */

const EVENT_EMOJIS = ['🎂', '✈️', '🎉', '💍', '🎓', '🏖️', '🎄', '❤️', '🏃', '📚', '💼', '🏥', '🎁', '🎤', '🏠', '📅']

export function EventsCard() {
  const { data, today } = useApp()
  const [sheet, setSheet] = useState<{ event: LifeEvent | null } | null>(null)
  const list = upcomingEvents(data, today).slice(0, 4)

  return (
    <Card eyebrow="COUNTDOWN" title="Fechas importantes" icon={<CalendarHeart size={19} />} right={<LinkButton onClick={() => setSheet({ event: null })}>+ Añadir</LinkButton>}>
      {list.length === 0 ? (
        <button onClick={() => setSheet({ event: null })} className="w-full rounded-2xl border-2 border-dashed border-lavender/30 px-4 py-4 text-left transition hover:border-lavender/60 hover:bg-lilac/30">
          <p className="text-[14px] font-semibold text-ink">🎂 ✈️ 🎉 Añade un cumpleaños, un viaje o un examen</p>
          <p className="mt-0.5 text-[12px] text-muted">Verás cuántos días faltan cada vez que abras la app.</p>
        </button>
      ) : (
        <ul className="space-y-2">
          {list.map(({ event, next, daysLeft }) => {
            const years = event.yearly ? yearsOn(event, next) : 0
            return (
              <li key={event.id}>
                <button onClick={() => setSheet({ event })} className="flex w-full items-center gap-3 rounded-2xl bg-cream px-3 py-2.5 text-left transition hover:bg-lilac/50">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface text-2xl">{event.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-ink">{event.title}</span>
                    <span className="block text-[12px] text-muted">
                      {formatShort(next)}
                      {years > 0 && ` · cumple ${years}`}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    {daysLeft === 0 ? (
                      <span className="rounded-full bg-lavender px-3 py-1 text-[12px] font-extrabold text-white">¡HOY!</span>
                    ) : (
                      <>
                        <span className="block text-[22px] font-extrabold leading-none tabular-nums text-lavender-dark">{daysLeft}</span>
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
    </Card>
  )
}

export function EventSheet({ state, onClose }: { state: { event: LifeEvent | null } | null; onClose: () => void }) {
  const { today, actions } = useApp()
  const confirm = useConfirm()
  const toast = useToast()
  const editing = state?.event ?? null
  const [title, setTitle] = useState('')
  const [emoji, setEmoji] = useState('🎂')
  const [date, setDate] = useState(today)
  const [yearly, setYearly] = useState(false)

  useEffect(() => {
    if (!state) return
    setTitle(editing?.title ?? '')
    setEmoji(editing?.emoji ?? '🎂')
    setDate(editing?.date ?? today)
    setYearly(editing?.yearly ?? false)
  }, [state, editing, today])

  const save = () => {
    if (!title.trim() || !date) return
    if (editing) actions.updateEvent(editing.id, { title, emoji, date, yearly })
    else {
      actions.addEvent({ title, emoji, date, yearly })
      toast({ emoji, message: 'Fecha guardada. ¡Cuenta atrás en marcha!' })
    }
    onClose()
  }

  return (
    <Modal open={!!state} onClose={onClose} title={editing ? 'Editar fecha' : 'Nueva fecha importante'}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <Label>¿Qué es?</Label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="Cumpleaños de mamá, viaje a Roma…" className={inputCls} autoFocus />
        <div className="mt-4">
          <Label>Emoji</Label>
          <div className="grid grid-cols-8 gap-1.5">
            {EVENT_EMOJIS.map((e) => (
              <button
                type="button"
                key={e}
                onClick={() => setEmoji(e)}
                className={`grid aspect-square place-items-center rounded-xl text-xl transition ${emoji === e ? 'bg-lilac ring-2 ring-lavender' : 'hover:bg-cream'}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4">
          <Label>Fecha</Label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} required />
        </div>
        <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-3">
          <span>
            <span className="block text-[14px] font-semibold text-ink">Se repite cada año</span>
            <span className="block text-[12px] text-muted">Para cumpleaños y aniversarios</span>
          </span>
          <input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} className="h-5 w-5 accent-[var(--color-lavender)]" />
        </label>
        <Button type="submit" className="mt-5 w-full" disabled={!title.trim() || !date}>
          {editing ? 'Guardar cambios' : 'Añadir fecha'}
        </Button>
        {editing && (
          <Button
            type="button"
            variant="soft-danger"
            className="mt-2 w-full"
            onClick={async () => {
              if (await confirm({ title: '¿Borrar esta fecha?', confirmLabel: 'Borrar', danger: true })) {
                actions.deleteEvent(editing.id)
                onClose()
              }
            }}
          >
            <Trash2 size={16} /> Borrar
          </Button>
        )}
      </form>
    </Modal>
  )
}

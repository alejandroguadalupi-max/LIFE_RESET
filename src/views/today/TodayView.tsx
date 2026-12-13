import { useEffect, useRef, useState } from 'react'
import { CalendarHeart, CloudUpload, Flame, Headphones, Minus, Moon, Plus, Sparkles, Wind } from 'lucide-react'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { CheckCircle } from '../../components/ItemRow'
import { ProgressBar } from '../../components/ProgressBar'
import { Ring } from '../../components/Ring'
import { Button, useToast } from '../../components/ui'
import { formatLongDate, fromKey, greeting } from '../../lib/date'
import { upcomingEvents, yearsOn } from '../../lib/review'
import { computeStreak, dayScore, dueHabits, habitStreak, isDone } from '../../lib/stats'
import type { Habit } from '../../lib/types'
import type { TabId } from '../../components/layout/tabs'
import type { AuthMode } from '../../components/AuthSheet'
import { useCloud } from '../../state/CloudContext'
import { useApp } from '../../state/AppContext'
import { StoryTeaser } from '../dopamine/DopamineView'
import { HabitSheet } from '../habits/HabitSheet'
import { useHabitToggle } from '../habits/useHabitToggle'
import { FocusOverlay } from './Focus'
import { TasksPanel } from './TasksPanel'
import { BreathOverlay } from './Wellbeing'

export function TodayView({ go, onAuth }: { go: (tab: TabId) => void; onAuth: (m: AuthMode) => void }) {
  return (
    <>
      <Greeting />
      <CloudNudge onAuth={onAuth} />
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <DayScoreCard />
          <HabitsTasksCard onManage={() => go('habitos')} />
        </div>
        <div className="space-y-4">
          <StoryTeaser onOpen={() => go('dopamina')} />
          <UpcomingCard onOpen={() => go('metas')} />
          <WellbeingCard />
        </div>
      </div>
    </>
  )
}

/* ---------- Cabecera ---------- */

function Greeting() {
  const { data, now } = useApp()
  const name = data.settings.userName
  return (
    <header className="animate-fade-up">
      <p className="text-[13px] font-medium text-muted">{formatLongDate(now)}</p>
      <h1 className="mt-1 text-[30px] font-extrabold leading-tight tracking-tight text-ink sm:text-[36px]">
        {greeting(now)}
        {name && (
          <>
            , <span className="bg-gradient-to-r from-lavender to-accent-deep bg-clip-text text-transparent">{name}</span>
          </>
        )}
        <span className="ml-2 inline-block origin-bottom animate-wave">✨</span>
      </h1>
    </header>
  )
}

/** Sin cuenta, los datos solo viven en este navegador: invitamos a guardarlos en la nube. */
function CloudNudge({ onAuth }: { onAuth: (m: AuthMode) => void }) {
  const cloud = useCloud()
  if (!cloud.enabled || cloud.loading || cloud.user) return null
  return (
    <button
      onClick={() => onAuth('signup')}
      className="mt-5 flex w-full animate-fade-up items-center gap-3 rounded-[22px] border border-lavender/25 bg-gradient-to-r from-lilac to-surface p-3.5 text-left transition hover:border-lavender/50"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-lavender to-accent-deep text-white">
        <CloudUpload size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-bold text-ink">Tus datos solo están en este dispositivo</span>
        <span className="block text-[12px] text-muted">Crea tu cuenta gratis y se guardarán solos en la nube, para siempre.</span>
      </span>
      <span className="shrink-0 rounded-full bg-lavender px-3 py-1.5 text-[12px] font-bold text-white">Guardar</span>
    </button>
  )
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** Fechas importantes de los próximos 7 días, con hoja de calendario. */
function UpcomingCard({ onOpen }: { onOpen: () => void }) {
  const { data, today } = useApp()
  const soon = upcomingEvents(data, today).filter((x) => x.daysLeft <= 7)
  if (!soon.length) return null
  return (
    <Card eyebrow="COMING UP" title="Se acerca" icon={<CalendarHeart size={19} />}>
      <ul className="-mx-2 space-y-1">
        {soon.map(({ event, next, daysLeft }) => {
          const d = fromKey(next)
          const years = event.yearly ? yearsOn(event, next) : 0
          return (
            <li key={event.id}>
              <button onClick={onOpen} className="flex w-full items-center gap-3.5 rounded-2xl px-2 py-2 text-left transition hover:bg-cream">
                <span className="w-12 shrink-0 overflow-hidden rounded-xl bg-surface text-center shadow-[0_2px_8px_-3px_rgba(0,0,0,0.18)] ring-1 ring-black/[0.06]">
                  <span className="block bg-gradient-to-r from-lavender to-accent-deep py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {d.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '')}
                  </span>
                  <span className="block py-1 text-[20px] font-extrabold leading-none text-ink tabular-nums">{d.getDate()}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold text-ink">
                    {event.emoji} {event.title}
                  </span>
                  <span className="block text-[12px] text-muted">
                    {cap(d.toLocaleDateString('es-ES', { weekday: 'long' }))}
                    {years > 0 && ` · cumple ${years}`}
                  </span>
                </span>
                <span className={`shrink-0 text-right ${daysLeft <= 1 ? 'text-accent-deep' : 'text-ink'}`}>
                  {daysLeft === 0 ? (
                    <span className="text-[13px] font-extrabold">¡Hoy!</span>
                  ) : (
                    <>
                      <span className="block text-[20px] font-extrabold leading-none tabular-nums">{daysLeft}</span>
                      <span className="block text-[11px] font-semibold text-muted">{daysLeft === 1 ? 'día' : 'días'}</span>
                    </>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

/* ---------- Puntuación del día ---------- */

function DayScoreCard() {
  const { data, today } = useApp()
  const { score, parts } = dayScore(data, today)
  const streak = computeStreak(data.activity, today)
  const pct = Math.round(score * 100)
  const message =
    pct === 100 ? '¡Día perfecto! Eres imparable 🎉' : pct >= 75 ? 'Casi lo tienes. ¡Un último empujón!' : pct >= 40 ? 'Vas muy bien, sigue así.' : pct > 0 ? 'Buen comienzo. Paso a paso.' : 'Tu día empieza con el primer check.'

  return (
    <Card className="relative overflow-hidden">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-lilac/60 blur-2xl" />
      <div className="relative flex items-center gap-5">
        <Ring value={score} size={124} stroke={13}>
          <div className="text-center">
            <p className="text-[34px] font-extrabold leading-none tracking-tight tabular-nums text-ink">{pct}%</p>
            <p className="mt-0.5 text-[11px] font-semibold text-muted">tu día</p>
          </div>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold tracking-[0.16em] text-lavender">DAILY SCORE</p>
          <p className="mt-0.5 text-[15px] font-bold leading-snug text-ink">{message}</p>
          {streak > 0 && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[12px] font-bold text-orange-500">
              <Flame size={13} fill="currentColor" /> {streak} {streak === 1 ? 'día' : 'días'} de racha
            </span>
          )}
        </div>
      </div>
      <div className={`relative mt-5 grid gap-2 ${parts.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {parts.map((p) => {
          const complete = p.done >= p.total
          return (
            <div key={p.key} className={`rounded-2xl px-3 py-2.5 transition-colors ${complete ? 'bg-mint-soft' : 'bg-cream'}`}>
              <p className={`text-[11px] font-semibold ${complete ? 'text-mint-dark' : 'text-muted'}`}>{p.label}</p>
              <p className="text-[15px] font-bold tabular-nums text-ink">{p.key === 'diary' ? (complete ? '✍️ Hecho' : '—') : `${p.done}/${p.total}`}</p>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

/* ---------- Hábitos y tareas: una tarjeta, se desliza de una a otra ---------- */

function HabitsTasksCard({ onManage }: { onManage: () => void }) {
  const { data, today } = useApp()
  const track = useRef<HTMLDivElement>(null)
  const panes = useRef<(HTMLDivElement | null)[]>([])
  const [page, setPage] = useState(0)
  const [height, setHeight] = useState<number>()
  const due = dueHabits(data, today)
  const habitsDone = due.filter((h) => isDone(data, h, today)).length
  const pending = data.tasks.filter((t) => !t.done).length

  // La tarjeta toma la altura de la página visible (sin huecos al cambiar).
  useEffect(() => {
    const el = panes.current[page]
    if (!el) return
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [page])

  const goTo = (i: number) => {
    const el = track.current
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
    setPage(i)
  }

  const tabs = [
    { label: 'Hábitos diarios', badge: due.length ? `${habitsDone}/${due.length}` : '', ok: due.length > 0 && habitsDone === due.length },
    { label: 'Tareas de hoy', badge: data.tasks.length ? (pending ? String(pending) : '✓') : '', ok: data.tasks.length > 0 && pending === 0 },
  ]

  return (
    <section className="animate-fade-up overflow-hidden rounded-[28px] border border-black/[0.04] bg-surface pt-4 shadow-[0_1px_2px_rgba(39,39,42,0.04),0_8px_24px_-12px_rgba(39,39,42,0.08)]">
      <div className="mx-4 flex rounded-2xl bg-cream p-1" role="tablist">
        {tabs.map((t, i) => (
          <button
            key={t.label}
            role="tab"
            aria-label={t.label}
            aria-selected={page === i}
            onClick={() => goTo(i)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-[14px] font-bold transition ${page === i ? 'bg-surface text-ink shadow-sm' : 'text-muted'}`}
          >
            {t.label}
            {t.badge && (
              <span className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${t.ok ? 'bg-mint-soft text-mint-dark' : 'bg-lilac text-lavender-dark'}`}>{t.badge}</span>
            )}
          </button>
        ))}
      </div>
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget
          const p = Math.round(el.scrollLeft / el.clientWidth)
          if (p !== page) setPage(p)
        }}
        className="flex snap-x snap-mandatory items-start overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ height, transition: 'height 0.25s ease' }}
      >
        <div ref={(el) => void (panes.current[0] = el)} className="w-full shrink-0 snap-start px-5 pb-5 pt-4">
          <HabitsPanel onManage={onManage} />
        </div>
        <div ref={(el) => void (panes.current[1] = el)} className="w-full shrink-0 snap-start px-5 pb-5 pt-4">
          <TasksPanel />
        </div>
      </div>
      <div className="-mt-2 flex justify-center gap-1.5 pb-3" aria-hidden>
        {[0, 1].map((i) => (
          <span key={i} className={`h-1.5 rounded-full transition-all ${page === i ? 'w-5 bg-lavender' : 'w-1.5 bg-black/15'}`} />
        ))}
      </div>
    </section>
  )
}

function HabitsPanel({ onManage }: { onManage: () => void }) {
  const { data, today } = useApp()
  const toggle = useHabitToggle()
  const [creating, setCreating] = useState(false)
  const due = dueHabits(data, today)
  const done = due.filter((h) => isDone(data, h, today)).length

  return (
    <div>
      {due.length > 0 && (
        <div className="mb-3">
          <ProgressBar value={done / due.length} label="Hábitos completados hoy" />
        </div>
      )}
      {due.length === 0 ? (
        <EmptyState icon={<Sparkles size={20} />} title="Crea tu primer hábito" text="Algo pequeño que quieras hacer todos los días." />
      ) : (
        <ul className="-mx-2">
          {due.map((h) => (
            <HabitRow key={h.id} habit={h} done={isDone(data, h, today)} streak={habitStreak(data, h, today)} onToggle={() => toggle(h)} />
          ))}
        </ul>
      )}
      <div className="mt-3 flex gap-2">
        <Button variant="ghost" className="h-11 flex-1 text-[14px]" onClick={() => setCreating(true)}>
          <Plus size={16} /> Nuevo
        </Button>
        {data.habits.length > 0 && (
          <Button variant="ghost" className="h-11 flex-1 text-[14px]" onClick={onManage}>
            Ver historial
          </Button>
        )}
      </div>
      <HabitSheet open={creating} onClose={() => setCreating(false)} />
    </div>
  )
}

function HabitRow({ habit, done, streak, onToggle }: { habit: Habit; done: boolean; streak: number; onToggle: () => void }) {
  return (
    <li className="flex animate-fade-up items-center gap-3 rounded-2xl px-2 py-1.5 transition-colors hover:bg-cream">
      <CheckCircle done={done} onClick={onToggle} label={`${done ? 'Desmarcar' : 'Completar'} hábito: ${habit.name}`} />
      <button onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left" tabIndex={-1}>
        <span className="text-lg leading-none">{habit.emoji}</span>
        <span className={`truncate text-[15px] transition-colors ${done ? 'text-muted line-through decoration-mint/70' : 'text-ink'}`}>{habit.name}</span>
      </button>
      {streak > 1 && <span className="shrink-0 text-[12px] font-bold text-orange-400">🔥 {streak}</span>}
    </li>
  )
}

/* ---------- Bienestar: agua, sueño, Focus y respirar en una sola tarjeta ---------- */

function WellbeingCard() {
  const { data, today, actions } = useApp()
  const toast = useToast()
  const [focus, setFocus] = useState(false)
  const [breath, setBreath] = useState(false)
  const water = data.water[today] ?? 0
  const goal = data.settings.waterGoal
  const sleep = data.sleep[today]
  const focusMin = data.focus[today] ?? 0
  const mindful = data.mindful[today] ?? 0

  const setWater = (v: number) => {
    if (v >= goal && water < goal) toast({ emoji: '💧', message: '¡Hidratación del día completada!' })
    actions.setWater(v)
  }

  const tile = 'rounded-2xl bg-cream p-3'
  const stepBtn = 'grid h-8 w-8 place-items-center rounded-full bg-surface text-ink shadow-sm transition active:scale-90 disabled:opacity-30'

  return (
    <Card eyebrow="WELLBEING" title="Bienestar" icon={<Sparkles size={19} />}>
      <div className="grid grid-cols-2 gap-2">
        <div className={tile}>
          <p className="text-[12px] font-semibold text-muted">💧 Agua</p>
          <p className={`text-[20px] font-extrabold tabular-nums ${water >= goal ? 'text-mint-dark' : 'text-ink'}`}>
            {water}
            <span className="text-[13px] font-bold text-muted">/{goal}</span>
          </p>
          <div className="mt-1 flex gap-1.5">
            <button className={stepBtn} onClick={() => setWater(water - 1)} disabled={water === 0} aria-label="Quitar un vaso">
              <Minus size={14} />
            </button>
            <button className={`${stepBtn} !bg-sky-100 text-sky-500`} onClick={() => setWater(water + 1)} aria-label="Añadir un vaso">
              <Plus size={14} />
            </button>
          </div>
        </div>
        <div className={tile}>
          <p className="flex items-center gap-1 text-[12px] font-semibold text-muted">
            <Moon size={12} /> Sueño
          </p>
          <p className={`text-[20px] font-extrabold tabular-nums ${sleep !== undefined && sleep >= data.settings.sleepGoal ? 'text-mint-dark' : 'text-ink'}`}>
            {sleep === undefined ? '—' : String(sleep).replace('.', ',')}
            <span className="text-[13px] font-bold text-muted"> h</span>
          </p>
          <div className="mt-1 flex gap-1.5">
            <button className={stepBtn} onClick={() => actions.setSleep((sleep ?? 7.5) - 0.5)} aria-label="Media hora menos de sueño">
              <Minus size={14} />
            </button>
            <button className={stepBtn} onClick={() => actions.setSleep(sleep === undefined ? 7 : sleep + 0.5)} aria-label="Media hora más de sueño">
              <Plus size={14} />
            </button>
          </div>
        </div>
        <button className={`${tile} text-left transition hover:bg-lilac/50 active:scale-[0.98]`} onClick={() => setFocus(true)}>
          <p className="flex items-center gap-1 text-[12px] font-semibold text-muted">
            <Headphones size={12} /> Focus
          </p>
          <p className="text-[20px] font-extrabold tabular-nums text-ink">
            {focusMin}
            <span className="text-[13px] font-bold text-muted"> min</span>
          </p>
          <p className="mt-1 text-[12px] font-bold text-lavender-dark">Empezar {data.settings.focusMinutes} min →</p>
        </button>
        <button className={`${tile} text-left transition hover:bg-lilac/50 active:scale-[0.98]`} onClick={() => setBreath(true)}>
          <p className="flex items-center gap-1 text-[12px] font-semibold text-muted">
            <Wind size={12} /> Respirar
          </p>
          <p className="text-[20px] font-extrabold tabular-nums text-ink">
            {mindful}
            <span className="text-[13px] font-bold text-muted"> min</span>
          </p>
          <p className="mt-1 text-[12px] font-bold text-lavender-dark">Respirar 2 min →</p>
        </button>
      </div>
      {focus && (
        <FocusOverlay
          minutes={data.settings.focusMinutes}
          task={data.tasks.find((t) => !t.done && t.important)?.text ?? data.tasks.find((t) => !t.done)?.text}
          onFinish={(m) => {
            if (m > 0) actions.addFocus(m)
            setFocus(false)
          }}
        />
      )}
      {breath && (
        <BreathOverlay
          minutes={2}
          onFinish={(m) => {
            if (m > 0) actions.addMindful(m)
            setBreath(false)
          }}
        />
      )}
    </Card>
  )
}

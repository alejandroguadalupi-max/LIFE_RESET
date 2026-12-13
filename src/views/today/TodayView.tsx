import { useState } from 'react'
import { CloudUpload, Flame, Headphones, Leaf, Minus, Moon, PenLine, Plus, Sparkles, Wind } from 'lucide-react'
import { Card, Pill } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { CheckCircle } from '../../components/ItemRow'
import { MoodPicker } from '../../components/MoodPicker'
import { ProgressBar } from '../../components/ProgressBar'
import { Ring } from '../../components/Ring'
import { Button, useToast } from '../../components/ui'
import { MOODS } from '../../lib/areas'
import { formatLongDate, formatShort, greeting } from '../../lib/date'
import { usePhoto } from '../../lib/photos'
import { quoteOfTheDay } from '../../lib/quotes'
import { upcomingEvents } from '../../lib/review'
import { computeStreak, dayScore, dueHabits, habitStreak, isDone } from '../../lib/stats'
import type { Habit } from '../../lib/types'
import type { TabId } from '../../components/layout/tabs'
import type { AuthMode } from '../../components/AuthSheet'
import { useCloud } from '../../state/CloudContext'
import { useApp } from '../../state/AppContext'
import { WeeklyGoalsCard } from '../goals/WeeklyGoalsCard'
import { HabitSheet } from '../habits/HabitSheet'
import { useHabitToggle } from '../habits/useHabitToggle'
import { FocusOverlay } from './Focus'
import { TasksCard } from './TasksCard'
import { BreathOverlay } from './Wellbeing'

export function TodayView({ go, onAuth }: { go: (tab: TabId) => void; onAuth: (m: AuthMode) => void }) {
  return (
    <>
      <Greeting />
      <CloudNudge onAuth={onAuth} />
      <UpcomingStrip onOpen={() => go('metas')} />
      <div className="mt-5 grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <DayScoreCard />
          <HabitsTodayCard onManage={() => go('habitos')} />
          <TasksCard />
        </div>
        <div className="space-y-4">
          <DiaryTodayCard onWrite={() => go('diario')} />
          <WeeklyGoalsCard compact onMore={() => go('metas')} />
          <WellbeingCard />
        </div>
      </div>
    </>
  )
}

/* ---------- Cabecera: saludo, inspiración y tu porqué ---------- */

function Greeting() {
  const { data, now } = useApp()
  const name = data.settings.userName
  const why = data.settings.why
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
      <p className="mt-2 text-[15px] font-medium italic text-lavender-dark/90">“{quoteOfTheDay(now)}”</p>
      {why && (
        <p className="mt-3 inline-flex max-w-full items-start gap-2 rounded-2xl bg-surface/70 px-3.5 py-2 text-[13px] text-ink ring-1 ring-black/[0.04]">
          <span className="shrink-0 font-bold text-lavender-dark">Mi porqué:</span>
          <span className="min-w-0">{why}</span>
        </p>
      )}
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

/** Fechas importantes de los próximos 7 días, en una franja discreta. */
function UpcomingStrip({ onOpen }: { onOpen: () => void }) {
  const { data, today } = useApp()
  const soon = upcomingEvents(data, today).filter((x) => x.daysLeft <= 7)
  if (!soon.length) return null
  return (
    <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      {soon.map(({ event, next, daysLeft }) => (
        <button key={event.id} onClick={onOpen} className="flex shrink-0 animate-fade-up items-center gap-2.5 rounded-full bg-surface py-1.5 pl-1.5 pr-4 ring-1 ring-lavender/25 transition hover:ring-lavender/60">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-lilac text-lg">{event.emoji}</span>
          <span className="text-left leading-tight">
            <span className="block text-[13px] font-bold text-ink">{event.title}</span>
            <span className="block text-[11px] font-semibold text-lavender-dark">{daysLeft === 0 ? '¡Es hoy!' : `en ${daysLeft} ${daysLeft === 1 ? 'día' : 'días'} · ${formatShort(next)}`}</span>
          </span>
        </button>
      ))}
    </div>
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

/* ---------- Hábitos ---------- */

function HabitsTodayCard({ onManage }: { onManage: () => void }) {
  const { data, today } = useApp()
  const toggle = useHabitToggle()
  const [creating, setCreating] = useState(false)
  const due = dueHabits(data, today)
  const done = due.filter((h) => isDone(data, h, today)).length
  const allDone = due.length > 0 && done === due.length

  return (
    <Card eyebrow="DAILY HABITS" title="Hábitos diarios" icon={<Leaf size={19} />} right={due.length > 0 ? <Pill success={allDone}>{done}/{due.length}</Pill> : undefined}>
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
    </Card>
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

/* ---------- Tu día (diario) ---------- */

function DiaryTodayCard({ onWrite }: { onWrite: () => void }) {
  const { data, today, actions } = useApp()
  const toast = useToast()
  const entry = data.journal[today]
  const url = usePhoto(entry?.photo)
  const wrote = !!entry?.note.trim()

  return (
    <Card eyebrow="JOURNAL" title="Tu día" icon={<PenLine size={19} />}>
      <p className="-mt-1 mb-2 text-[13px] font-semibold text-ink">¿Cómo te sientes?</p>
      <MoodPicker
        value={entry?.mood}
        onChange={(m) => {
          if (!entry?.mood) toast({ emoji: MOODS[m - 1].emoji, message: 'Ánimo registrado. Gracias por escucharte.' })
          actions.setMood(m)
        }}
      />
      {(wrote || url) && (
        <button onClick={onWrite} className="mt-4 flex w-full gap-3 rounded-2xl bg-cream p-3 text-left transition hover:bg-lilac/40">
          {url && <img src={url} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />}
          <p className="line-clamp-3 text-[14px] leading-snug text-ink">{wrote ? entry!.note : 'Foto del día guardada 📸'}</p>
        </button>
      )}
      <Button variant={wrote ? 'ghost' : 'primary'} className="mt-4 w-full" onClick={onWrite}>
        <PenLine size={16} /> {wrote ? 'Seguir escribiendo' : 'Escribir cómo fue mi día'}
      </Button>
    </Card>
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

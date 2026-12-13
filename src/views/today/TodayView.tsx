import { useState } from 'react'
import { CloudUpload, Droplet, Flame, Leaf, Minus, Plus, Smile, Sparkles, Wallet } from 'lucide-react'
import { Card, LinkButton, Pill } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { CheckCircle } from '../../components/ItemRow'
import { MoodPicker } from '../../components/MoodPicker'
import { ProgressBar } from '../../components/ProgressBar'
import { Ring } from '../../components/Ring'
import { Button, useToast } from '../../components/ui'
import { MOODS } from '../../lib/areas'
import { formatLongDate, greeting, monthOf } from '../../lib/date'
import { formatMoney, formatMoneyShort } from '../../lib/money'
import { quoteOfTheDay } from '../../lib/quotes'
import { computeStreak, dayScore, dueHabits, habitStreak, isDone, monthSummary, spentOn } from '../../lib/stats'
import type { Habit } from '../../lib/types'
import type { TabId } from '../../components/layout/tabs'
import type { AuthMode } from '../../components/AuthSheet'
import { useCloud } from '../../state/CloudContext'
import { useApp } from '../../state/AppContext'
import { TransactionSheet, type TxSheetState } from '../finance/TransactionSheet'
import { WeeklyGoalsCard } from '../goals/WeeklyGoalsCard'
import { HabitSheet } from '../habits/HabitSheet'
import { useHabitToggle } from '../habits/useHabitToggle'
import { FocusCard } from './Focus'
import { TasksCard } from './TasksCard'
import { BreathCard, EventsCard, IntentionsCard, SleepCard } from './Wellbeing'

export function TodayView({ go, onAuth }: { go: (tab: TabId) => void; onAuth: (m: AuthMode) => void }) {
  return (
    <>
      <Greeting />
      <CloudNudge onAuth={onAuth} />
      <div className="mt-6 grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <DayScoreCard />
          <IntentionsCard />
          <HabitsTodayCard onManage={() => go('habitos')} />
          <TasksCard />
          <WeeklyGoalsCard compact onMore={() => go('metas')} />
        </div>
        <div className="space-y-4">
          <MoodCard onJournal={() => go('tu')} />
          <EventsCard />
          <WaterCard />
          <SleepCard />
          <FocusCard />
          <BreathCard />
          <MoneyTodayCard onMore={() => go('dinero')} />
        </div>
      </div>
    </>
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
      <p className="mt-2 text-[15px] font-medium italic text-lavender-dark/90">“{quoteOfTheDay(now)}”</p>
    </header>
  )
}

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
      <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {parts.map((p, i) => {
          const complete = p.done >= p.total
          const lastOdd = parts.length % 2 === 1 && i === parts.length - 1
          return (
            <div key={p.key} className={`rounded-2xl px-3 py-2.5 transition-colors ${complete ? 'bg-mint-soft' : 'bg-cream'} ${lastOdd ? 'col-span-2 sm:col-span-1' : ''}`}>
              <p className={`text-[11px] font-semibold ${complete ? 'text-mint-dark' : 'text-muted'}`}>{p.label}</p>
              <p className="text-[15px] font-bold tabular-nums text-ink">{p.key === 'mood' ? (complete ? MOODS[(data.journal[today]?.mood ?? 3) - 1].emoji : '—') : `${p.done}/${p.total}`}</p>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function MoodCard({ onJournal }: { onJournal: () => void }) {
  const { data, today, actions } = useApp()
  const toast = useToast()
  const mood = data.journal[today]?.mood
  return (
    <Card eyebrow="CHECK-IN" title="¿Cómo te sientes hoy?" icon={<Smile size={19} />} right={mood && <LinkButton onClick={onJournal}>Diario →</LinkButton>}>
      <MoodPicker
        value={mood}
        onChange={(m) => {
          if (!mood) toast({ emoji: MOODS[m - 1].emoji, message: 'Ánimo registrado. Gracias por escucharte.' })
          actions.setMood(m)
        }}
      />
    </Card>
  )
}

function HabitsTodayCard({ onManage }: { onManage: () => void }) {
  const { data, today } = useApp()
  const toggle = useHabitToggle()
  const [creating, setCreating] = useState(false)
  const due = dueHabits(data, today)
  const done = due.filter((h) => isDone(data, h, today)).length
  const allDone = due.length > 0 && done === due.length

  return (
    <Card
      eyebrow="DAILY HABITS"
      title="Hábitos de hoy"
      icon={<Leaf size={19} />}
      right={due.length > 0 ? <Pill success={allDone}>{done}/{due.length}</Pill> : undefined}
    >
      {due.length > 0 && (
        <div className="mb-3">
          <ProgressBar value={done / due.length} label="Hábitos completados hoy" />
        </div>
      )}

      {data.habits.length === 0 ? (
        <EmptyState icon={<Sparkles size={20} />} title="Crea tu primer hábito" text="Algo pequeño que quieras hacer cada día." />
      ) : due.length === 0 ? (
        <EmptyState icon={<Leaf size={20} />} title="Hoy toca descansar" text="Ningún hábito programado para hoy. ¡Disfruta!" />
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
            Gestionar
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

function WaterCard() {
  const { data, today, actions } = useApp()
  const toast = useToast()
  const goal = data.settings.waterGoal
  const value = data.water[today] ?? 0

  const set = (v: number) => {
    if (v >= goal && value < goal) toast({ emoji: '💧', message: '¡Hidratación del día completada!' })
    actions.setWater(v)
  }

  return (
    <Card
      eyebrow="HYDRATION"
      title="Agua"
      icon={<Droplet size={19} />}
      right={
        <span className={`text-[13px] font-bold tabular-nums ${value >= goal ? 'text-mint-dark' : 'text-lavender-dark'}`}>
          {value}/{goal} vasos
        </span>
      }
    >
      <div className="flex items-center gap-2">
        <button onClick={() => set(value - 1)} disabled={value === 0} aria-label="Quitar un vaso" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream text-ink transition hover:bg-lilac/60 disabled:opacity-30">
          <Minus size={16} />
        </button>
        <div className={`flex flex-1 ${Math.max(goal, value) > 8 ? 'flex-wrap justify-center' : 'justify-between'}`}>
          {Array.from({ length: Math.max(goal, value) }, (_, i) => {
            const filled = i < value
            return (
              <button
                key={i}
                onClick={() => set(filled && i === value - 1 ? i : i + 1)}
                aria-label={`${i + 1} vasos`}
                className={`grid h-9 w-[26px] place-items-center transition active:scale-90 ${filled ? 'text-sky-400' : 'text-black/10 hover:text-sky-200'}`}
              >
                <Droplet size={24} fill="currentColor" strokeWidth={1.5} className={filled ? 'animate-pop' : ''} />
              </button>
            )
          })}
        </div>
        <button onClick={() => set(value + 1)} aria-label="Añadir un vaso" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-500 transition hover:bg-sky-200 active:scale-90">
          <Plus size={16} strokeWidth={2.5} />
        </button>
      </div>
    </Card>
  )
}

function MoneyTodayCard({ onMore }: { onMore: () => void }) {
  const { data, today } = useApp()
  const [sheet, setSheet] = useState<TxSheetState>(null)
  const spentToday = spentOn(data, today)
  const m = monthSummary(data, monthOf(today))
  const budget = data.settings.monthlyBudget

  return (
    <Card eyebrow="MONEY" title="Dinero" icon={<Wallet size={19} />} right={<LinkButton onClick={onMore}>Ver todo</LinkButton>}>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-cream px-3.5 py-3">
          <p className="text-[12px] text-muted">Gastado hoy</p>
          <p className="text-lg font-extrabold tabular-nums text-ink">{formatMoney(spentToday)}</p>
        </div>
        <div className="rounded-2xl bg-cream px-3.5 py-3">
          <p className="text-[12px] text-muted">Balance del mes</p>
          <p className={`text-lg font-extrabold tabular-nums ${m.balance < 0 ? 'text-rose-500' : 'text-ink'}`}>{formatMoneyShort(m.balance)}</p>
        </div>
      </div>
      {budget > 0 && (
        <div className="mt-3">
          <ProgressBar value={m.expense / budget} label="Presupuesto del mes usado" />
          <p className="mt-1 text-[12px] text-muted">
            {formatMoneyShort(m.expense)} de {formatMoneyShort(budget)} de presupuesto
          </p>
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="dark" className="h-11 text-[14px]" onClick={() => setSheet({ type: 'expense' })}>
          <Minus size={16} /> Gasto
        </Button>
        <Button variant="ghost" className="h-11 bg-mint-soft text-[14px] text-mint-dark hover:bg-mint/25" onClick={() => setSheet({ type: 'income' })}>
          <Plus size={16} /> Ingreso
        </Button>
      </div>
      <TransactionSheet state={sheet} onClose={() => setSheet(null)} />
    </Card>
  )
}

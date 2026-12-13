import { useState } from 'react'
import { CalendarDays, Check, ListChecks, Plus, Sparkles } from 'lucide-react'
import { Card, PageTitle } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { CheckCircle } from '../../components/ItemRow'
import { Ring } from '../../components/Ring'
import { Button, Segmented } from '../../components/ui'
import { addDays, dow, formatDay, fromKey, WEEKDAY_LETTERS, weekDays } from '../../lib/date'
import { habitDay, habitStreak, isDone, isDue } from '../../lib/stats'
import type { Habit } from '../../lib/types'
import { useApp } from '../../state/AppContext'
import { frequencyLabel, HabitSheet } from './HabitSheet'
import { HistoryPanel } from './HistoryPanel'
import { useHabitToggle } from './useHabitToggle'

export function HabitsView() {
  const { data, today } = useApp()
  const [sheet, setSheet] = useState<{ habit: Habit | null } | null>(null)
  const [view, setView] = useState<'today' | 'history'>('today')

  const week = weekDays(today)
  const dueToday = data.habits.filter((h) => isDue(h, today))
  const rest = data.habits.filter((h) => !isDue(h, today))

  return (
    <>
      <PageTitle
        title="Hábitos"
        subtitle="La constancia gana a la motivación."
        right={
          <Button onClick={() => setSheet({ habit: null })} className="h-11 px-4">
            <Plus size={18} strokeWidth={2.5} /> Nuevo
          </Button>
        }
      />

      <div className="mb-4 max-w-sm">
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: 'today', label: <><ListChecks size={15} /> Esta semana</> },
            { value: 'history', label: <><CalendarDays size={15} /> Historial</> },
          ]}
        />
      </div>

      {view === 'history' ? (
        <HistoryPanel />
      ) : (
      <>
      <Card className="mb-4">
        <div className="flex justify-between gap-1">
          {week.map((d, i) => {
            const r = habitDay(data, d)
            const future = d > today
            return (
              <div key={d} className={`flex flex-1 flex-col items-center gap-1.5 rounded-2xl py-2 ${d === today ? 'bg-lilac/60' : ''}`}>
                <span className={`text-[11px] font-bold ${d === today ? 'text-lavender-dark' : 'text-muted'}`}>{WEEKDAY_LETTERS[i]}</span>
                <Ring value={future || !r.due ? 0 : r.done / r.due} size={36} stroke={4}>
                  {!future && r.due > 0 && r.done === r.due ? (
                    <Check size={14} strokeWidth={3} className="text-mint-dark" />
                  ) : (
                    <span className={`text-[12px] font-bold tabular-nums ${future ? 'text-muted/50' : 'text-ink'}`}>{fromKey(d).getDate()}</span>
                  )}
                </Ring>
              </div>
            )
          })}
        </div>
      </Card>

      {data.habits.length === 0 ? (
        <Card>
          <EmptyState icon={<Sparkles size={20} />} title="Crea tu primer hábito" text="Algo pequeño que quieras hacer de forma constante." />
          <Button className="mt-4 w-full" onClick={() => setSheet({ habit: null })}>
            <Plus size={18} /> Nuevo hábito
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {dueToday.map((h) => (
            <HabitCard key={h.id} habit={h} onOpen={() => setSheet({ habit: h })} />
          ))}
          {rest.length > 0 && <p className="mt-2 px-1 text-[11px] font-bold tracking-[0.14em] text-muted lg:col-span-2">HOY TOCA DESCANSAR</p>}
          {rest.map((h) => (
            <HabitCard key={h.id} habit={h} onOpen={() => setSheet({ habit: h })} />
          ))}
        </div>
      )}

      <p className="mt-4 px-1 text-center text-[12px] text-muted">¿Se te olvidó marcar algo? Toca los puntos de los últimos días para corregirlo.</p>
      </>
      )}

      <HabitSheet open={!!sheet} habit={sheet?.habit} onClose={() => setSheet(null)} />
    </>
  )
}

function HabitCard({ habit, onOpen }: { habit: Habit; onOpen: () => void }) {
  const { data, today } = useApp()
  const toggle = useHabitToggle()
  const dueToday = isDue(habit, today)
  const doneToday = isDone(data, habit, today)
  const streak = habitStreak(data, habit, today)
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))

  return (
    <div className={`animate-fade-up rounded-[24px] border bg-surface p-4 shadow-[0_1px_2px_rgba(39,39,42,0.04)] transition ${doneToday ? 'border-mint/40' : 'border-black/[0.04]'}`}>
      <div className="flex items-center gap-3">
        <button onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Ver y editar ${habit.name}`}>
          <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl transition ${doneToday ? 'bg-mint-soft' : 'bg-lilac/70'}`}>{habit.emoji}</span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold text-ink">{habit.name}</span>
            <span className="mt-0.5 flex items-center gap-2 text-[12px] text-muted">
              {frequencyLabel(habit.days)}
              {streak > 0 && <span className="font-semibold text-orange-400">🔥 {streak}</span>}
            </span>
          </span>
        </button>
        {dueToday ? (
          <CheckCircle size={36} done={doneToday} onClick={() => toggle(habit)} label={`${doneToday ? 'Desmarcar' : 'Completar'} hábito: ${habit.name}`} />
        ) : (
          <span className="rounded-full bg-cream px-3 py-1 text-[11px] font-semibold text-muted">Descanso</span>
        )}
      </div>

      <div className="mt-3 flex justify-between gap-1 border-t border-black/[0.04] pt-3">
        {last7.map((d) => {
          const due = isDue(habit, d)
          const done = isDone(data, habit, d)
          return (
            <button
              key={d}
              disabled={!due}
              onClick={() => toggle(habit, d)}
              title={formatDay(d, today)}
              aria-label={`${formatDay(d, today)}: ${!due ? 'no toca' : done ? 'hecho, desmarcar' : 'sin hacer, marcar'}`}
              className="flex flex-1 flex-col items-center gap-1 disabled:cursor-default"
            >
              <span className={`text-[10px] font-bold ${d === today ? 'text-lavender-dark' : 'text-muted/80'}`}>{WEEKDAY_LETTERS[dow(d)]}</span>
              <span
                className={`grid h-6 w-6 place-items-center rounded-full transition ${
                  !due ? 'bg-black/[0.03]' : done ? 'bg-mint text-white' : 'border-2 border-dashed border-lavender/40 hover:border-lavender'
                }`}
              >
                {due && done && <Check size={12} strokeWidth={3.5} />}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

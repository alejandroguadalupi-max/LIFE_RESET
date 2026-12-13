import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Heatmap } from '../../components/Heatmap'
import { Button, inputCls, Label, Modal, useConfirm } from '../../components/ui'
import { HABIT_EMOJIS } from '../../lib/areas'
import { formatDay, WEEKDAY_LETTERS } from '../../lib/date'
import { ALL_DAYS } from '../../lib/logic'
import { habitBestStreak, habitRate, habitStreak, isDone, isDue } from '../../lib/stats'
import type { Habit } from '../../lib/types'
import { useApp } from '../../state/AppContext'

const PRESETS = [
  { label: 'Todos los días', days: ALL_DAYS },
  { label: 'Entre semana', days: [0, 1, 2, 3, 4] },
  { label: 'Fin de semana', days: [5, 6] },
]

export function frequencyLabel(days: number[]) {
  const p = PRESETS.find((x) => x.days.length === days.length && x.days.every((d) => days.includes(d)))
  if (p) return p.label
  return days.map((d) => WEEKDAY_LETTERS[d]).join(' · ')
}

/** Crear o editar un hábito. En modo edición muestra sus estadísticas e historial. */
export function HabitSheet({ open, habit, onClose }: { open: boolean; habit?: Habit | null; onClose: () => void }) {
  const { data, today, actions } = useApp()
  const confirm = useConfirm()
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState(HABIT_EMOJIS[0])
  const [days, setDays] = useState<number[]>(ALL_DAYS)

  useEffect(() => {
    if (!open) return
    setName(habit?.name ?? '')
    setEmoji(habit?.emoji ?? HABIT_EMOJIS[Math.floor(Math.random() * 8)])
    setDays(habit?.days ?? ALL_DAYS)
  }, [open, habit])

  const toggleDay = (d: number) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()))
  const valid = name.trim().length > 0 && days.length > 0

  const save = () => {
    if (!valid) return
    if (habit) actions.updateHabit(habit.id, { name, emoji, days })
    else actions.addHabit(name, emoji, days)
    onClose()
  }

  const remove = async () => {
    if (!habit) return
    const ok = await confirm({
      title: `¿Eliminar “${habit.name}”?`,
      message: 'Dejará de aparecer en tu día. Tu actividad pasada se mantiene en tus estadísticas.',
      confirmLabel: 'Eliminar',
      danger: true,
    })
    if (ok) {
      actions.deleteHabit(habit.id)
      onClose()
    }
  }

  const stats = habit && {
    streak: habitStreak(data, habit, today),
    best: habitBestStreak(data, habit, today),
    rate: habitRate(data, habit, today, 30),
    total: Object.values(data.habitLog).filter((ids) => ids.includes(habit.id)).length,
  }

  return (
    <Modal open={open} onClose={onClose} title={habit ? 'Editar hábito' : 'Nuevo hábito'} wide>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <div className="flex items-center gap-3">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-lilac text-[28px]">{emoji}</div>
          <input
            autoFocus={!habit}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="Ej.: Meditar 5 minutos"
            aria-label="Nombre del hábito"
            className={inputCls}
          />
        </div>

        <div className="mt-4">
          <Label>Icono</Label>
          <div className="grid grid-cols-8 gap-1.5">
            {HABIT_EMOJIS.map((e) => (
              <button
                type="button"
                key={e}
                onClick={() => setEmoji(e)}
                aria-label={`Icono ${e}`}
                aria-pressed={emoji === e}
                className={`grid aspect-square place-items-center rounded-xl text-xl transition active:scale-90 ${emoji === e ? 'bg-lilac ring-2 ring-lavender' : 'hover:bg-cream'}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <Label>¿Qué días?</Label>
          <div className="flex gap-1.5">
            {WEEKDAY_LETTERS.map((l, i) => (
              <button
                type="button"
                key={l}
                onClick={() => toggleDay(i)}
                aria-pressed={days.includes(i)}
                aria-label={`Día ${l}`}
                className={`h-10 flex-1 rounded-xl text-sm font-bold transition active:scale-95 ${days.includes(i) ? 'bg-lavender text-white' : 'bg-cream text-muted hover:bg-lilac/60'}`}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                type="button"
                key={p.label}
                onClick={() => setDays(p.days)}
                className="rounded-full bg-cream px-3 py-1.5 text-[12px] font-semibold text-muted transition hover:bg-lilac/60 hover:text-lavender-dark"
              >
                {p.label}
              </button>
            ))}
          </div>
          {days.length === 0 && <p className="mt-2 text-[12px] text-rose-500">Elige al menos un día.</p>}
        </div>

        {habit && stats && (
          <div className="mt-6 rounded-3xl bg-cream p-4">
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                [stats.streak, 'racha'],
                [stats.best, 'mejor'],
                [`${Math.round(stats.rate.rate * 100)}%`, '30 días'],
                [stats.total, 'total'],
              ].map(([v, l]) => (
                <div key={l}>
                  <p className="text-xl font-extrabold tabular-nums text-ink">{v}</p>
                  <p className="text-[11px] text-muted">{l}</p>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Heatmap
                today={today}
                weeks={15}
                value={(d) => (isDue(habit, d) ? (isDone(data, habit, d) ? 1 : 0) : null)}
                title={(d) => `${formatDay(d, today)}: ${isDue(habit, d) ? (isDone(data, habit, d) ? 'hecho ✓' : 'sin hacer') : 'no tocaba'}`}
              />
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-3">
          {habit && (
            <Button type="button" variant="soft-danger" onClick={remove} aria-label="Eliminar hábito" className="px-4">
              <Trash2 size={18} />
            </Button>
          )}
          <Button type="submit" disabled={!valid} className="flex-1">
            {habit ? 'Guardar cambios' : 'Crear hábito'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

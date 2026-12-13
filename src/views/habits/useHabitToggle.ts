import { useCelebrate } from '../../components/Confetti'
import { useToast } from '../../components/ui'
import { habitDay, isDone } from '../../lib/stats'
import type { DateKey, Habit } from '../../lib/types'
import { useApp } from '../../state/AppContext'

/** Marca/desmarca un hábito y celebra cuando se completan todos los de hoy. */
export function useHabitToggle() {
  const { data, today, actions } = useApp()
  const toast = useToast()
  const celebrate = useCelebrate()

  return (h: Habit, day: DateKey = today) => {
    const wasDone = isDone(data, h, day)
    if (!wasDone && day === today) {
      const { due, done } = habitDay(data, today)
      if (due > 0 && done + 1 === due) {
        celebrate()
        toast({ emoji: '🎉', message: '¡Todos tus hábitos de hoy completados!' })
      }
    }
    actions.toggleHabit(h.id, day)
  }
}

import { Target, Trophy } from 'lucide-react'
import { AddInput } from '../../components/AddInput'
import { Card, LinkButton, Pill } from '../../components/Card'
import { useCelebrate } from '../../components/Confetti'
import { EmptyState } from '../../components/EmptyState'
import { ItemRow } from '../../components/ItemRow'
import { useConfirm, useToast } from '../../components/ui'
import { addDays, formatShort } from '../../lib/date'
import { MAX_GOALS } from '../../lib/logic'
import type { Goal } from '../../lib/types'
import { useApp } from '../../state/AppContext'

/** Objetivos de la semana (máx. 3). `compact` = versión para la pestaña Hoy. */
export function WeeklyGoalsCard({ compact, onMore }: { compact?: boolean; onMore?: () => void }) {
  const { data, actions } = useApp()
  const confirm = useConfirm()
  const toast = useToast()
  const celebrate = useCelebrate()
  const goals = data.goals
  const doneCount = goals.filter((g) => g.done).length

  const toggle = (g: Goal) => {
    if (!g.done) {
      if (doneCount + 1 === goals.length) {
        celebrate()
        toast({ emoji: '🏆', message: '¡Todos tus propósitos de la semana cumplidos!' })
      } else toast({ emoji: '🎯', message: '¡Objetivo semanal conseguido!' })
    }
    actions.toggleGoal(g.id)
  }

  const remove = async (g: Goal) => {
    const ok = await confirm({ title: `¿Eliminar “${g.text}”?`, message: 'Este propósito se borrará.', confirmLabel: 'Eliminar', danger: true })
    if (ok) actions.deleteGoal(g.id)
  }

  return (
    <Card
      eyebrow="WEEKLY INTENTIONS"
      title="Propósitos de la semana"
      icon={<Target size={19} />}
      right={compact && onMore ? <LinkButton onClick={onMore}>Ver metas</LinkButton> : goals.length > 0 && <Pill success={doneCount === goals.length}>{doneCount}/{goals.length}</Pill>}
    >
      {!compact && (
        <p className="-mt-2 mb-3 text-[13px] text-muted">
          Semana del {formatShort(data.goalsWeek)} al {formatShort(addDays(data.goalsWeek, 6))} · máx. {MAX_GOALS}
        </p>
      )}

      {goals.length === 0 ? (
        <EmptyState icon={<Trophy size={20} />} title="Elige hasta 3 propósitos" text="Lo que haría que esta semana mereciera la pena: terminar un libro, ir 3 veces al gym, llamar a tus abuelos…" />
      ) : (
        <ul className="-mx-2">
          {goals.map((g) => (
            <ItemRow key={g.id} kind="propósito" text={g.text} done={g.done} onToggle={() => toggle(g)} onEdit={(text) => actions.editGoal(g.id, text)} onDelete={() => remove(g)} />
          ))}
        </ul>
      )}

      <div className="mt-3">
        {goals.length < MAX_GOALS ? (
          <AddInput placeholder="Nuevo propósito para esta semana…" label="Añadir propósito" onAdd={actions.addGoal} />
        ) : (
          !compact && <p className="rounded-2xl bg-cream px-4 py-3 text-center text-[13px] text-muted">3 de 3 propósitos. Enfócate en lo importante ✨</p>
        )}
      </div>
    </Card>
  )
}

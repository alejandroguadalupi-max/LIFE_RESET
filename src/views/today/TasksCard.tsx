import { CheckCheck, ListTodo } from 'lucide-react'
import { AddInput } from '../../components/AddInput'
import { Card, Pill } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { ItemRow } from '../../components/ItemRow'
import { useToast } from '../../components/ui'
import type { Task } from '../../lib/types'
import { useApp } from '../../state/AppContext'

export function TasksCard() {
  const { data, actions } = useApp()
  const toast = useToast()
  const tasks = data.tasks
  // Importantes primero; dentro de cada grupo, el orden de creación.
  const pending = tasks.filter((t) => !t.done).sort((a, b) => Number(b.important) - Number(a.important))
  const completed = tasks.filter((t) => t.done)

  const toggle = (t: Task) => {
    if (!t.done && pending.length === 1) toast({ emoji: '✅', message: '¡Todas las tareas de hoy hechas!' })
    actions.toggleTask(t.id)
  }

  const remove = (t: Task) => {
    const index = tasks.indexOf(t)
    actions.deleteTask(t.id)
    toast({ message: 'Tarea eliminada', action: { label: 'Deshacer', onClick: () => actions.restoreTask(t, index) } })
  }

  const row = (t: Task) => (
    <ItemRow
      key={t.id}
      kind="tarea"
      text={t.text}
      done={t.done}
      maxLength={120}
      important={t.important}
      onToggleImportant={() => actions.toggleImportant(t.id)}
      onToggle={() => toggle(t)}
      onEdit={(text) => actions.editTask(t.id, text)}
      onDelete={() => remove(t)}
    />
  )

  return (
    <Card
      eyebrow="TODAY'S TASKS"
      title="Tareas de hoy"
      icon={<ListTodo size={19} />}
      right={tasks.length > 0 && <Pill success={pending.length === 0}>{pending.length === 0 ? 'Todo hecho' : `${pending.length} pendiente${pending.length > 1 ? 's' : ''}`}</Pill>}
    >
      <AddInput placeholder="¿Qué tienes que hacer hoy?" label="Añadir tarea" maxLength={120} onAdd={(t) => actions.addTask(t)} />

      <div className="mt-3">
        {tasks.length === 0 ? (
          <EmptyState icon={<CheckCheck size={20} />} title="Tu día está despejado" text="Escribe una tarea y pulsa Enter. Marca con ★ las importantes." />
        ) : (
          <>
            {pending.length > 0 && <ul className="-mx-2">{pending.map(row)}</ul>}
            {completed.length > 0 && (
              <div className={pending.length > 0 ? 'mt-3 border-t border-black/[0.05] pt-3' : ''}>
                <p className="mb-1 px-0.5 text-[11px] font-bold tracking-[0.14em] text-muted">COMPLETADAS · {completed.length}</p>
                <ul className="-mx-2">{completed.map(row)}</ul>
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  )
}

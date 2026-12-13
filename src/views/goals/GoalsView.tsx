import { useEffect, useState, type ReactNode } from 'react'
import { CalendarDays, ChevronDown, Mountain, Pencil, Plus, Trash2 } from 'lucide-react'
import { AddInput } from '../../components/AddInput'
import { Card, PageTitle } from '../../components/Card'
import { useCelebrate } from '../../components/Confetti'
import { EmptyState } from '../../components/EmptyState'
import { CheckCircle } from '../../components/ItemRow'
import { ProgressBar } from '../../components/ProgressBar'
import { Button, inputCls, Label, Modal, useConfirm, useToast } from '../../components/ui'
import { AREAS, areaOf } from '../../lib/areas'
import { diffDays, formatShort } from '../../lib/date'
import type { AreaId, LifeGoal } from '../../lib/types'
import { useApp } from '../../state/AppContext'
import { WeeklyGoalsCard } from './WeeklyGoalsCard'

const goalProgress = (g: LifeGoal) => (g.done ? 1 : g.steps.length ? g.steps.filter((s) => s.done).length / g.steps.length : 0)

export function GoalsView({ header }: { header?: ReactNode }) {
  const { data } = useApp()
  const [area, setArea] = useState<AreaId | 'all'>('all')
  const [sheet, setSheet] = useState<{ goal: LifeGoal | null } | null>(null)
  const [showDone, setShowDone] = useState(false)

  const filtered = data.lifeGoals.filter((g) => area === 'all' || g.area === area)
  const active = filtered.filter((g) => !g.done)
  const done = filtered.filter((g) => g.done)

  return (
    <>
      <PageTitle
        title="Metas"
        subtitle="Lo que quieres conseguir, paso a paso."
        right={
          <Button onClick={() => setSheet({ goal: null })} className="h-11 px-4">
            <Plus size={18} strokeWidth={2.5} /> Meta
          </Button>
        }
      />
      {header}

      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr] lg:items-start">
        <div className="space-y-4">
          <WeeklyGoalsCard />

          <Card eyebrow="LIFE AREAS" title="Tu vida en equilibrio" icon={<Mountain size={19} />}>
            <div className="grid grid-cols-3 gap-2">
              {AREAS.map((a) => {
                const goals = data.lifeGoals.filter((g) => g.area === a.id)
                const pct = goals.length ? goals.reduce((s, g) => s + goalProgress(g), 0) / goals.length : 0
                const selected = area === a.id
                return (
                  <button
                    key={a.id}
                    onClick={() => setArea(selected ? 'all' : a.id)}
                    aria-pressed={selected}
                    className={`relative overflow-hidden rounded-2xl p-3 text-left transition active:scale-95 ${selected ? 'bg-lilac ring-2 ring-lavender' : 'bg-cream hover:bg-lilac/50'}`}
                  >
                    <div className="absolute inset-x-0 bottom-0 bg-lavender/15 transition-[height] duration-700" style={{ height: `${pct * 100}%` }} />
                    <span className="relative block text-2xl">{a.emoji}</span>
                    <span className="relative mt-1 block truncate text-[12px] font-semibold text-ink">{a.label}</span>
                    <span className="relative block text-[11px] text-muted">{goals.length ? `${goals.length} ${goals.length === 1 ? 'meta' : 'metas'} · ${Math.round(pct * 100)}%` : 'Sin metas'}</span>
                  </button>
                )
              })}
            </div>
          </Card>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <p className="text-[11px] font-bold tracking-[0.14em] text-muted">{area === 'all' ? 'TODAS TUS METAS' : `${areaOf(area).label.toUpperCase()}`}</p>
            {area !== 'all' && (
              <button onClick={() => setArea('all')} className="text-[12px] font-semibold text-lavender-dark">
                Ver todas
              </button>
            )}
          </div>

          {active.length === 0 && (
            <Card>
              <EmptyState icon={<Mountain size={20} />} title="Piensa en grande" text="Una meta con pasos pequeños: correr 10 km, aprender inglés, mudarte…" />
              <Button className="mt-4 w-full" onClick={() => setSheet({ goal: null })}>
                <Plus size={18} /> Crear meta
              </Button>
            </Card>
          )}

          {active.map((g) => (
            <LifeGoalCard key={g.id} goal={g} onEdit={() => setSheet({ goal: g })} />
          ))}

          {done.length > 0 && (
            <div>
              <button onClick={() => setShowDone((v) => !v)} className="flex w-full items-center justify-between rounded-2xl px-1 py-2 text-[13px] font-semibold text-muted">
                🏆 Conseguidas ({done.length})
                <ChevronDown size={16} className={`transition ${showDone ? 'rotate-180' : ''}`} />
              </button>
              {showDone && (
                <div className="space-y-3">
                  {done.map((g) => (
                    <LifeGoalCard key={g.id} goal={g} onEdit={() => setSheet({ goal: g })} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <LifeGoalSheet open={!!sheet} goal={sheet?.goal} defaultArea={area === 'all' ? 'salud' : area} onClose={() => setSheet(null)} />
    </>
  )
}

function LifeGoalCard({ goal, onEdit }: { goal: LifeGoal; onEdit: () => void }) {
  const { today, actions } = useApp()
  const toast = useToast()
  const celebrate = useCelebrate()
  const [open, setOpen] = useState(false)
  const a = areaOf(goal.area)
  const p = goalProgress(goal)
  const doneSteps = goal.steps.filter((s) => s.done).length
  const daysLeft = goal.deadline ? diffDays(today, goal.deadline) : null
  const nextStep = goal.steps.find((s) => !s.done)

  const toggleGoal = () => {
    if (!goal.done) {
      celebrate()
      toast({ emoji: '🏆', message: '¡Meta conseguida! Eres imparable.' })
    }
    actions.toggleLifeGoal(goal.id)
  }

  return (
    <div className={`animate-fade-up rounded-[24px] border bg-surface p-4 shadow-[0_1px_2px_rgba(39,39,42,0.04)] ${goal.done ? 'border-mint/40' : 'border-black/[0.04]'}`}>
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-lilac/70 text-2xl">{a.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className={`text-[15px] font-semibold ${goal.done ? 'text-muted line-through decoration-mint/70' : 'text-ink'}`}>{goal.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted">
            <span>{a.label}</span>
            {goal.deadline && (
              <span className={`flex items-center gap-1 ${!goal.done && daysLeft !== null && daysLeft < 0 ? 'text-rose-500' : ''}`}>
                <CalendarDays size={12} />
                {goal.done
                  ? formatShort(goal.deadline)
                  : daysLeft === 0
                    ? 'Vence hoy'
                    : daysLeft! > 0
                      ? `Faltan ${daysLeft} ${daysLeft === 1 ? 'día' : 'días'}`
                      : `Venció hace ${-daysLeft!} días`}
              </span>
            )}
          </p>
        </div>
        <button onClick={onEdit} aria-label={`Editar meta ${goal.title}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted/70 transition hover:bg-lilac/60 hover:text-lavender-dark">
          <Pencil size={15} />
        </button>
      </div>

      <div className="mt-3">
        <ProgressBar value={p} label={`Progreso de ${goal.title}`} />
      </div>

      {(goal.steps.length > 0 || !goal.done) && (
        <button onClick={() => setOpen((v) => !v)} className="mt-2 flex items-center gap-1 text-[12px] font-semibold text-lavender-dark" aria-expanded={open}>
          {goal.steps.length ? `${doneSteps}/${goal.steps.length} pasos` : 'Añadir pasos'}
          <ChevronDown size={14} className={`transition ${open ? 'rotate-180' : ''}`} />
        </button>
      )}

      {!open && nextStep && !goal.done && (
        <div className="mt-2 flex items-center gap-3 rounded-2xl bg-cream px-3 py-2">
          <CheckCircle size={24} done={false} onClick={() => actions.toggleStep(goal.id, nextStep.id)} label={`Completar paso: ${nextStep.text}`} />
          <span className="min-w-0 flex-1 text-[13px] text-ink">
            <span className="text-muted">Siguiente: </span>
            {nextStep.text}
          </span>
        </div>
      )}

      {open && (
        <div className="mt-2">
          <ul className="-mx-1">
            {goal.steps.map((s) => (
              <li key={s.id} className="group flex items-center gap-3 rounded-xl px-1 py-1.5 hover:bg-cream">
                <CheckCircle size={24} done={s.done} onClick={() => actions.toggleStep(goal.id, s.id)} label={`${s.done ? 'Desmarcar' : 'Completar'} paso: ${s.text}`} />
                <span className={`min-w-0 flex-1 text-[14px] ${s.done ? 'text-muted line-through' : 'text-ink'}`}>{s.text}</span>
                <button
                  onClick={() => actions.deleteStep(goal.id, s.id)}
                  aria-label={`Eliminar paso: ${s.text}`}
                  className="grid h-7 w-7 place-items-center rounded-full text-muted/60 transition hover:bg-rose-50 hover:text-rose-500 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Trash2 size={13} />
                </button>
              </li>
            ))}
          </ul>
          {!goal.done && (
            <div className="mt-2">
              <AddInput placeholder="Siguiente paso…" label="Añadir paso" onAdd={(t) => actions.addStep(goal.id, t)} />
            </div>
          )}
        </div>
      )}

      {!goal.done && goal.steps.length > 0 && doneSteps === goal.steps.length && (
        <Button className="mt-3 w-full" onClick={toggleGoal}>
          🏆 Marcar meta como conseguida
        </Button>
      )}
      {!goal.done && goal.steps.length === 0 && (
        <button onClick={toggleGoal} className="mt-3 w-full rounded-2xl bg-cream py-2.5 text-[13px] font-semibold text-muted transition hover:bg-mint-soft hover:text-mint-dark">
          Marcar como conseguida
        </button>
      )}
      {goal.done && (
        <button onClick={toggleGoal} className="mt-3 text-[12px] font-semibold text-muted hover:text-ink">
          Reabrir meta
        </button>
      )}
    </div>
  )
}

function LifeGoalSheet({ open, goal, defaultArea, onClose }: { open: boolean; goal?: LifeGoal | null; defaultArea: AreaId; onClose: () => void }) {
  const { today, actions } = useApp()
  const confirm = useConfirm()
  const [title, setTitle] = useState('')
  const [area, setArea] = useState<AreaId>('salud')
  const [deadline, setDeadline] = useState('')
  const [steps, setSteps] = useState('')

  useEffect(() => {
    if (!open) return
    setTitle(goal?.title ?? '')
    setArea(goal?.area ?? defaultArea)
    setDeadline(goal?.deadline ?? '')
    setSteps('')
  }, [open, goal, defaultArea])

  const valid = title.trim().length > 0

  const remove = async () => {
    if (!goal) return
    const ok = await confirm({ title: `¿Eliminar “${goal.title}”?`, message: 'Se borrará la meta y todos sus pasos.', confirmLabel: 'Eliminar', danger: true })
    if (ok) {
      actions.deleteLifeGoal(goal.id)
      onClose()
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={goal ? 'Editar meta' : 'Nueva meta'} wide>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          if (goal) actions.updateLifeGoal(goal.id, { title, area, deadline: deadline || undefined })
          else actions.addLifeGoal(title, area, deadline || undefined, steps.split('\n'))
          onClose()
        }}
      >
        <Label>¿Qué quieres conseguir?</Label>
        <input autoFocus={!goal} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Ej.: Correr una carrera de 10 km" className={inputCls} />

        <div className="mt-4">
          <Label>Área de tu vida</Label>
          <div className="grid grid-cols-3 gap-2">
            {AREAS.map((a) => (
              <button
                type="button"
                key={a.id}
                onClick={() => setArea(a.id)}
                aria-pressed={area === a.id}
                className={`flex items-center gap-1.5 rounded-2xl px-2.5 py-2.5 text-[12px] font-semibold transition active:scale-95 ${area === a.id ? 'bg-lilac text-lavender-dark ring-2 ring-lavender' : 'bg-cream text-ink hover:bg-lilac/50'}`}
              >
                <span className="text-base">{a.emoji}</span>
                <span className="truncate">{a.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <Label>Fecha límite (opcional)</Label>
          <input type="date" value={deadline} min={goal ? undefined : today} onChange={(e) => setDeadline(e.target.value)} className={inputCls} />
        </div>

        {!goal && (
          <div className="mt-4">
            <Label>Primeros pasos (uno por línea, opcional)</Label>
            <textarea
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              rows={3}
              placeholder={'Comprar zapatillas\nCorrer 3 km\nApuntarme a la carrera'}
              className={`${inputCls} resize-none`}
            />
          </div>
        )}

        <div className="mt-6 flex gap-3">
          {goal && (
            <Button type="button" variant="soft-danger" onClick={remove} aria-label="Eliminar meta" className="px-4">
              <Trash2 size={18} />
            </Button>
          )}
          <Button type="submit" disabled={!valid} className="flex-1">
            {goal ? 'Guardar cambios' : 'Crear meta'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

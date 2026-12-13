import { useEffect, useState } from 'react'
import { Check, Pencil, Plus, Send, Trash2, Trophy } from 'lucide-react'
import { Card } from '../../components/Card'
import { useCelebrate } from '../../components/Confetti'
import { Button, inputCls, Label, Modal, useConfirm, useToast } from '../../components/ui'
import { diffDays, formatDay, fromKey } from '../../lib/date'
import type { LifeGoal } from '../../lib/types'
import { useApp } from '../../state/AppContext'

/** Tus metas y, en cada una, lo que vas haciendo para acercarte. */
export function GoalsPanel() {
  const { data } = useApp()
  const [editing, setEditing] = useState<{ goal: LifeGoal | null } | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const active = data.lifeGoals.filter((g) => !g.done)
  const achieved = data.lifeGoals.filter((g) => g.done)
  const goal = data.lifeGoals.find((g) => g.id === open) ?? null

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {active.length === 0 ? (
        <FirstGoal />
      ) : (
        <>
          {active.map((g) => (
            <GoalCard key={g.id} goal={g} onOpen={() => setOpen(g.id)} />
          ))}
          <Button variant="ghost" className="w-full" onClick={() => setEditing({ goal: null })}>
            <Plus size={17} /> Añadir otra meta
          </Button>
        </>
      )}

      {achieved.length > 0 && (
        <Card eyebrow="ACHIEVED" title={`Conseguidas · ${achieved.length}`} icon={<Trophy size={19} />}>
          <ul className="-mx-2">
            {achieved.map((g) => (
              <li key={g.id}>
                <button onClick={() => setOpen(g.id)} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition hover:bg-cream">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mint-soft text-mint-dark">
                    <Check size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold text-ink">{g.title}</span>
                    <span className="block text-[12px] text-muted">
                      {g.completedOn && `Conseguida el ${fromKey(g.completedOn).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}`} · {g.notes.length} {g.notes.length === 1 ? 'avance' : 'avances'}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <GoalEditSheet state={editing} onClose={() => setEditing(null)} />
      <GoalSheet goal={goal} onClose={() => setOpen(null)} onEdit={(g) => setEditing({ goal: g })} />
    </div>
  )
}

/** Sin metas todavía: te pregunta directamente. */
function FirstGoal() {
  const { actions } = useApp()
  const toast = useToast()
  const [title, setTitle] = useState('')
  const [why, setWhy] = useState('')
  return (
    <section className="animate-fade-up rounded-[28px] bg-gradient-to-br from-lavender to-accent-deep p-6 text-white shadow-[0_20px_50px_-20px_var(--color-lavender)]">
      <p className="text-[11px] font-bold tracking-[0.18em] opacity-90">EMPIEZA AQUÍ</p>
      <h2 className="mt-1 text-[24px] font-extrabold leading-tight">¿Qué quieres conseguir?</h2>
      <p className="mt-1 text-[13px] opacity-90">Una meta de verdad: algo que te haga sentir orgulloso cuando lo logres.</p>
      <form
        className="mt-4 space-y-2.5"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim()) return
          actions.addLifeGoal(title, 'mente', undefined, [], why)
          toast({ emoji: '🎯', message: 'Meta guardada. Ahora, a por el primer paso.' })
          setTitle('')
          setWhy('')
        }}
      >
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Ej.: Correr mi primera media maratón" className="w-full rounded-2xl bg-white/95 px-4 py-3 text-[15px] text-[#27272a] outline-none placeholder:text-[#888]" />
        <textarea value={why} onChange={(e) => setWhy(e.target.value)} maxLength={200} rows={2} placeholder="¿Por qué es importante para ti? (opcional)" className="w-full resize-none rounded-2xl bg-white/95 px-4 py-3 text-[14px] text-[#27272a] outline-none placeholder:text-[#888]" />
        <button type="submit" disabled={!title.trim()} className="h-12 w-full rounded-2xl bg-white text-[15px] font-bold text-accent-deep transition active:scale-[0.98] disabled:opacity-60">
          Guardar mi meta
        </button>
      </form>
    </section>
  )
}

/** Tarjeta de una meta: lo último que hiciste y un campo para apuntar el avance de hoy. */
function GoalCard({ goal, onOpen }: { goal: LifeGoal; onOpen: () => void }) {
  const { today, actions } = useApp()
  const toast = useToast()
  const [text, setText] = useState('')
  const last = goal.notes[0]
  const doneToday = last?.day === today
  const days = diffDays(goal.createdOn, today) + 1
  const sinceLast = last ? diffDays(last.day, today) : null

  return (
    <Card>
      <button onClick={onOpen} className="block w-full text-left">
        <p className="text-[11px] font-bold tracking-[0.16em] text-lavender">
          MI META · DÍA {days}
        </p>
        <h3 className="mt-1 text-[20px] font-extrabold leading-tight tracking-tight text-ink">{goal.title}</h3>
        {goal.why && <p className="mt-1 text-[13px] italic text-muted">«{goal.why}»</p>}
        <p className="mt-2 text-[12px] font-semibold text-muted">
          {goal.notes.length === 0
            ? 'Aún no has apuntado ningún avance'
            : `${goal.notes.length} ${goal.notes.length === 1 ? 'avance' : 'avances'} · el último ${sinceLast === 0 ? 'hoy' : sinceLast === 1 ? 'ayer' : `hace ${sinceLast} días`}`}
        </p>
        {last && <p className="mt-2 line-clamp-2 rounded-2xl bg-cream px-3 py-2 text-[14px] text-ink/85">{last.text}</p>}
      </button>

      <form
        className="mt-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim()) return
          actions.addGoalNote(goal.id, text)
          setText('')
          toast({ emoji: '💪', message: 'Un paso más cerca. Así se hace.' })
        }}
      >
        <p className="mb-1.5 text-[13px] font-bold text-ink">{doneToday ? '✓ Hoy ya has dado un paso. ¿Algo más?' : '¿Qué has hecho hoy para acercarte?'}</p>
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            rows={2}
            placeholder="Aunque sea pequeño, cuenta."
            className={`${inputCls} min-h-[52px] flex-1 resize-none text-[14px]`}
          />
          <button type="submit" disabled={!text.trim()} aria-label="Guardar avance" className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-2xl bg-lavender text-white transition active:scale-95 disabled:opacity-40">
            <Send size={18} />
          </button>
        </div>
      </form>
    </Card>
  )
}

/** Detalle de una meta: su porqué y todo lo que has hecho, día a día. */
function GoalSheet({ goal, onClose, onEdit }: { goal: LifeGoal | null; onClose: () => void; onEdit: (g: LifeGoal) => void }) {
  const { today, actions } = useApp()
  const confirm = useConfirm()
  const celebrate = useCelebrate()
  return (
    <Modal open={!!goal} onClose={onClose} title={goal?.done ? 'Meta conseguida 🏆' : 'Mi meta'} wide>
      {goal && (
        <div>
          <h3 className="text-[22px] font-extrabold leading-tight tracking-tight text-ink">{goal.title}</h3>
          {goal.why && <p className="mt-1 text-[14px] italic text-muted">«{goal.why}»</p>}

          <p className="mt-5 text-[12px] font-bold tracking-[0.12em] text-muted">LO QUE HAS HECHO</p>
          {goal.notes.length === 0 ? (
            <p className="mt-2 rounded-2xl bg-cream px-4 py-3 text-[13px] text-muted">Todavía nada. El primer paso es el más importante.</p>
          ) : (
            <ol className="mt-2 space-y-2 border-l-2 border-lilac pl-4">
              {goal.notes.map((n) => (
                <li key={n.id} className="group relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-lavender" />
                  <p className="text-[12px] font-semibold text-lavender-dark">{formatDay(n.day, today)}</p>
                  <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-ink">{n.text}</p>
                  <button
                    onClick={async () => {
                      if (await confirm({ title: '¿Borrar este avance?', confirmLabel: 'Borrar', danger: true })) actions.deleteGoalNote(goal.id, n.id)
                    }}
                    aria-label="Borrar avance"
                    className="absolute right-0 top-0 rounded-full p-1 text-muted opacity-60 transition hover:text-rose-500 hover:opacity-100"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ol>
          )}

          <Button
            className="mt-6 w-full"
            variant={goal.done ? 'ghost' : 'primary'}
            onClick={() => {
              if (!goal.done) celebrate()
              actions.toggleLifeGoal(goal.id)
            }}
          >
            {goal.done ? 'Volver a ponerla en marcha' : <><Trophy size={17} /> ¡La he conseguido!</>}
          </Button>
          <div className="mt-2 flex gap-2">
            <Button
              variant="ghost"
              className="flex-1"
              onClick={() => {
                onClose()
                onEdit(goal)
              }}
            >
              <Pencil size={15} /> Editar
            </Button>
            <Button
              variant="soft-danger"
              className="flex-1"
              onClick={async () => {
                if (await confirm({ title: '¿Borrar esta meta?', message: 'Se borrarán también todos sus avances.', confirmLabel: 'Borrar', danger: true })) {
                  actions.deleteLifeGoal(goal.id)
                  onClose()
                }
              }}
            >
              <Trash2 size={15} /> Borrar
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

function GoalEditSheet({ state, onClose }: { state: { goal: LifeGoal | null } | null; onClose: () => void }) {
  const { actions } = useApp()
  const toast = useToast()
  const editing = state?.goal ?? null
  const [title, setTitle] = useState('')
  const [why, setWhy] = useState('')
  useEffect(() => {
    if (!state) return
    setTitle(editing?.title ?? '')
    setWhy(editing?.why ?? '')
  }, [state, editing])

  return (
    <Modal open={!!state} onClose={onClose} title={editing ? 'Editar meta' : 'Nueva meta'}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim()) return
          if (editing) actions.updateLifeGoal(editing.id, { title, why })
          else {
            actions.addLifeGoal(title, 'mente', undefined, [], why)
            toast({ emoji: '🎯', message: 'Meta guardada. Ahora, a por el primer paso.' })
          }
          onClose()
        }}
      >
        <Label>¿Qué quieres conseguir?</Label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Ej.: Aprender inglés" className={inputCls} autoFocus={!editing} />
        <div className="mt-4">
          <Label>¿Por qué es importante para ti?</Label>
          <textarea value={why} onChange={(e) => setWhy(e.target.value)} maxLength={200} rows={3} placeholder="Opcional, pero te ayudará en los días difíciles" className={`${inputCls} resize-none`} />
        </div>
        <Button type="submit" className="mt-5 w-full" disabled={!title.trim()}>
          {editing ? 'Guardar cambios' : 'Guardar meta'}
        </Button>
      </form>
    </Modal>
  )
}

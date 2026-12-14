import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button, inputCls, Label, Modal, useConfirm, useToast } from '../../components/ui'
import { uid } from '../../lib/id'
import type { DateKey, LifeEvent } from '../../lib/types'
import { useApp } from '../../state/AppContext'

const EVENT_EMOJIS = ['🎂', '✈️', '🎉', '💍', '🎓', '🏖️', '🎄', '❤️', '🏃', '📚', '💼', '🏥', '🎁', '🎤', '🏠', '📅']

export type EventSheetState = { event: LifeEvent | null; date?: DateKey } | null

/** Crear o editar una fecha importante. */
export function EventSheet({ state, onClose }: { state: EventSheetState; onClose: () => void }) {
  const { today, actions } = useApp()
  const confirm = useConfirm()
  const toast = useToast()
  const editing = state?.event ?? null
  const [title, setTitle] = useState('')
  const [emoji, setEmoji] = useState('🎂')
  const [date, setDate] = useState(today)
  const [yearly, setYearly] = useState(false)

  useEffect(() => {
    if (!state) return
    setTitle(editing?.title ?? '')
    setEmoji(editing?.emoji ?? '📅')
    setDate(editing?.date ?? state.date ?? today)
    setYearly(editing?.yearly ?? false)
  }, [state, editing, today])

  const save = () => {
    const name = title.trim().replace(/\s+/g, ' ').slice(0, 60)
    if (!name || !date) return
    if (editing) actions.updateEvent(editing.id, { title: name, emoji, date, yearly })
    else actions.addEvent({ id: uid(), title: name, emoji, date, yearly })
    toast({ emoji, message: editing ? 'Fecha actualizada' : 'Fecha guardada' })
    onClose()
  }

  return (
    <Modal open={!!state} onClose={onClose} title={editing ? 'Editar fecha' : 'Nueva fecha'}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <Label>¿Qué es?</Label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="Cumpleaños de mamá, viaje a Roma…" className={inputCls} autoFocus={!editing} />
        <div className="mt-4">
          <Label>Emoji</Label>
          <div className="grid grid-cols-8 gap-1.5">
            {EVENT_EMOJIS.map((e) => (
              <button
                type="button"
                key={e}
                onClick={() => setEmoji(e)}
                aria-label={`Emoji ${e}`}
                className={`grid aspect-square place-items-center rounded-xl text-xl transition ${emoji === e ? 'bg-lilac ring-2 ring-lavender' : 'hover:bg-cream'}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4">
          <Label>Fecha</Label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} required />
        </div>
        <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-3">
          <span>
            <span className="block text-[14px] font-semibold text-ink">Se repite cada año</span>
            <span className="block text-[12px] text-muted">Para cumpleaños y aniversarios</span>
          </span>
          <input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} className="h-5 w-5 accent-[var(--color-lavender)]" />
        </label>

        <Button type="submit" className="mt-5 w-full" disabled={!title.trim() || !date}>
          {editing ? 'Guardar cambios' : 'Guardar fecha'}
        </Button>
        {editing && (
          <Button
            type="button"
            variant="soft-danger"
            className="mt-2 w-full"
            onClick={async () => {
              if (await confirm({ title: '¿Borrar esta fecha?', confirmLabel: 'Borrar', danger: true })) {
                actions.deleteEvent(editing.id)
                onClose()
              }
            }}
          >
            <Trash2 size={16} /> Borrar
          </Button>
        )}
      </form>
    </Modal>
  )
}

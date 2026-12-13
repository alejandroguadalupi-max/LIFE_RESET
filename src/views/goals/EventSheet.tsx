import { useEffect, useState } from 'react'
import { BellRing, Trash2 } from 'lucide-react'
import { Button, inputCls, Label, Modal, useConfirm, useToast } from '../../components/ui'
import { addToCalendar } from '../../lib/ics'
import { uid } from '../../lib/id'
import type { LifeEvent } from '../../lib/types'
import { useApp } from '../../state/AppContext'

const EVENT_EMOJIS = ['🎂', '✈️', '🎉', '💍', '🎓', '🏖️', '🎄', '❤️', '🏃', '📚', '💼', '🏥', '🎁', '🎤', '🏠', '📅']

/** Crear o editar una fecha importante. Se puede llevar al calendario del móvil con avisos. */
export function EventSheet({ state, onClose }: { state: { event: LifeEvent | null } | null; onClose: () => void }) {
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
    setEmoji(editing?.emoji ?? '🎂')
    setDate(editing?.date ?? today)
    setYearly(editing?.yearly ?? false)
  }, [state, editing, today])

  const save = (withCalendar: boolean) => {
    const name = title.trim().replace(/\s+/g, ' ').slice(0, 60)
    if (!name || !date) return
    const event: LifeEvent = { id: editing?.id ?? uid(), title: name, emoji, date, yearly }
    if (editing) actions.updateEvent(editing.id, { title: name, emoji, date, yearly })
    else actions.addEvent(event)
    if (withCalendar) addToCalendar([event], name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))
    toast({ emoji, message: withCalendar ? 'Te avisará tu calendario: 1 semana antes, el día antes y el mismo día' : editing ? 'Fecha actualizada' : 'Fecha guardada. Te avisaremos al abrir la app.' })
    onClose()
  }

  return (
    <Modal open={!!state} onClose={onClose} title={editing ? 'Editar fecha' : 'Nueva fecha importante'}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save(false)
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

        <Button type="button" className="mt-5 w-full" disabled={!title.trim() || !date} onClick={() => save(true)}>
          <BellRing size={17} /> {editing ? 'Guardar y avisarme en el móvil' : 'Añadir y avisarme en el móvil'}
        </Button>
        <p className="mt-1.5 text-center text-[11px] leading-snug text-muted">Se añade a tu calendario con avisos 1 semana antes, el día antes y el mismo día, aunque no abras la app.</p>
        <Button type="submit" variant="ghost" className="mt-3 w-full" disabled={!title.trim() || !date}>
          {editing ? 'Solo guardar cambios' : 'Solo guardar aquí'}
        </Button>
        {editing && (
          <Button
            type="button"
            variant="soft-danger"
            className="mt-2 w-full"
            onClick={async () => {
              if (await confirm({ title: '¿Borrar esta fecha?', message: 'Si la añadiste a tu calendario, bórrala también allí.', confirmLabel: 'Borrar', danger: true })) {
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

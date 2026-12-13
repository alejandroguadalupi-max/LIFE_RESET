import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useCelebrate } from '../../components/Confetti'
import { Button, inputCls, Label, Modal, useConfirm, useToast } from '../../components/ui'
import { formatMoney, parseAmount } from '../../lib/money'
import type { SavingsGoal } from '../../lib/types'
import { useApp } from '../../state/AppContext'

const SAVING_EMOJIS = ['🐷', '✈️', '🏠', '🚗', '💻', '🎓', '💍', '🛟', '🎁', '📱', '🏖️', '🎸']

/** Crear o editar una hucha. */
export function SavingSheet({ open, saving, onClose }: { open: boolean; saving?: SavingsGoal | null; onClose: () => void }) {
  const { actions } = useApp()
  const confirm = useConfirm()
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🐷')
  const [target, setTarget] = useState('')

  useEffect(() => {
    if (!open) return
    setName(saving?.name ?? '')
    setEmoji(saving?.emoji ?? '🐷')
    setTarget(saving ? (saving.target / 100).toString().replace('.', ',') : '')
  }, [open, saving])

  const cents = parseAmount(target)
  const valid = name.trim() && cents !== null

  const remove = async () => {
    if (!saving) return
    const ok = await confirm({ title: `¿Eliminar la hucha “${saving.name}”?`, message: 'Se borrará junto con lo que llevas ahorrado en ella.', confirmLabel: 'Eliminar', danger: true })
    if (ok) {
      actions.deleteSaving(saving.id)
      onClose()
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={saving ? 'Editar hucha' : 'Nueva hucha'}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid || cents === null) return
          if (saving) actions.updateSaving(saving.id, { name, emoji, target: cents })
          else actions.addSaving(name, emoji, cents)
          onClose()
        }}
      >
        <Label>¿Para qué ahorras?</Label>
        <input autoFocus={!saving} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Ej.: Viaje a Japón" className={inputCls} />
        <div className="mt-3 grid grid-cols-6 gap-1.5">
          {SAVING_EMOJIS.map((e) => (
            <button
              type="button"
              key={e}
              onClick={() => setEmoji(e)}
              aria-label={`Icono ${e}`}
              aria-pressed={emoji === e}
              className={`grid aspect-square place-items-center rounded-xl text-xl transition ${emoji === e ? 'bg-lilac ring-2 ring-lavender' : 'hover:bg-cream'}`}
            >
              {e}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <Label>Objetivo (€)</Label>
          <input value={target} onChange={(e) => setTarget(e.target.value)} inputMode="decimal" placeholder="1.000" className={inputCls} />
        </div>
        <div className="mt-6 flex gap-3">
          {saving && (
            <Button type="button" variant="soft-danger" onClick={remove} aria-label="Eliminar hucha" className="px-4">
              <Trash2 size={18} />
            </Button>
          )}
          <Button type="submit" disabled={!valid} className="flex-1">
            {saving ? 'Guardar' : 'Crear hucha'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/** Añadir o retirar dinero de una hucha. */
export function DepositSheet({ saving, onClose }: { saving: SavingsGoal | null; onClose: () => void }) {
  const { actions } = useApp()
  const toast = useToast()
  const celebrate = useCelebrate()
  const [amount, setAmount] = useState('')

  useEffect(() => {
    if (saving) setAmount('')
  }, [saving])

  const cents = parseAmount(amount)

  const apply = (sign: 1 | -1) => {
    if (!saving || cents === null) return
    actions.depositSaving(saving.id, sign * cents)
    if (sign > 0 && saving.saved < saving.target && saving.saved + cents >= saving.target) {
      celebrate()
      toast({ emoji: '🏆', message: `¡Hucha “${saving.name}” completada!` })
    } else toast({ emoji: sign > 0 ? '🐷' : '↩️', message: `${sign > 0 ? 'Añadido' : 'Retirado'}: ${formatMoney(cents)}` })
    onClose()
  }

  return (
    <Modal open={!!saving} onClose={onClose} title={saving ? `${saving.emoji} ${saving.name}` : ''}>
      {saving && (
        <>
          <p className="-mt-2 text-sm text-muted">
            Llevas {formatMoney(saving.saved)} de {formatMoney(saving.target)}
          </p>
          <div className="mt-5 flex items-baseline justify-center gap-1">
            <input
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
              inputMode="decimal"
              placeholder="0"
              aria-label="Importe"
              className="w-full min-w-0 bg-transparent text-center text-5xl font-extrabold tracking-tight text-ink outline-none placeholder:text-black/15"
            />
            <span className="text-3xl font-bold text-muted">€</span>
          </div>
          <div className="mt-6 flex gap-3">
            <Button variant="ghost" className="flex-1" disabled={cents === null || saving.saved === 0} onClick={() => apply(-1)}>
              Retirar
            </Button>
            <Button className="flex-1" disabled={cents === null} onClick={() => apply(1)}>
              Añadir
            </Button>
          </div>
        </>
      )}
    </Modal>
  )
}

import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button, inputCls, Label, Modal, Segmented, useToast } from '../../components/ui'
import { categoriesFor, formatMoney, parseAmount } from '../../lib/money'
import type { Transaction, TxType } from '../../lib/types'
import { useApp } from '../../state/AppContext'

export type TxSheetState = { type: TxType; tx?: Transaction } | null

/** Añadir o editar un gasto/ingreso. */
export function TransactionSheet({ state, onClose }: { state: TxSheetState; onClose: () => void }) {
  const { data, today, actions } = useApp()
  const toast = useToast()
  const [type, setType] = useState<TxType>('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(today)

  const editing = state?.tx

  useEffect(() => {
    if (!state) return
    const t = state.tx
    setType(t?.type ?? state.type)
    setAmount(t ? (t.amount / 100).toString().replace('.', ',') : '')
    setCategory(t?.category ?? '')
    setNote(t?.note ?? '')
    setDate(t?.date ?? today)
  }, [state, today])

  const cents = parseAmount(amount)
  const cats = categoriesFor(type)
  const valid = cents !== null && !!category && !!date && date <= today

  const save = () => {
    if (!valid || cents === null) return
    const tx = { type, amount: cents, category, note, date }
    if (editing) actions.updateTx(editing.id, tx)
    else {
      actions.addTx(tx)
      toast({ emoji: type === 'expense' ? '💸' : '💰', message: `${type === 'expense' ? 'Gasto' : 'Ingreso'} de ${formatMoney(cents)} guardado` })
    }
    onClose()
  }

  const remove = () => {
    if (!editing) return
    const index = data.transactions.findIndex((t) => t.id === editing.id)
    actions.deleteTx(editing.id)
    toast({ message: 'Movimiento eliminado', action: { label: 'Deshacer', onClick: () => actions.restoreTx(editing, index) } })
    onClose()
  }

  return (
    <Modal open={!!state} onClose={onClose} title={editing ? 'Editar movimiento' : type === 'expense' ? 'Nuevo gasto' : 'Nuevo ingreso'} wide>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <Segmented
          value={type}
          onChange={(v) => {
            setType(v)
            setCategory('')
          }}
          options={[
            { value: 'expense', label: '↓ Gasto' },
            { value: 'income', label: '↑ Ingreso' },
          ]}
        />

        <div className="mt-5 flex items-baseline justify-center gap-1">
          <input
            autoFocus={!editing}
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
            inputMode="decimal"
            placeholder="0"
            aria-label="Importe en euros"
            className={`w-full min-w-0 bg-transparent text-center text-5xl font-extrabold tracking-tight outline-none placeholder:text-black/15 ${type === 'income' ? 'text-mint-dark' : 'text-ink'}`}
          />
          <span className="text-3xl font-bold text-muted">€</span>
        </div>
        {amount && cents === null && <p className="mt-1 text-center text-[12px] text-rose-500">Escribe un importe válido, por ejemplo 12,50</p>}

        <div className="mt-5">
          <Label>Categoría</Label>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {cats.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setCategory(c.id)}
                aria-pressed={category === c.id}
                className={`flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-[12px] font-semibold transition active:scale-95 ${
                  category === c.id ? 'bg-lilac text-lavender-dark ring-2 ring-lavender' : 'bg-cream text-ink hover:bg-lilac/50'
                }`}
              >
                <span className="text-xl leading-none">{c.emoji}</span>
                <span className="truncate">{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={80} placeholder="Nota (opcional)" aria-label="Nota" className={inputCls} />
          <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} aria-label="Fecha" className={`${inputCls} w-auto`} />
        </div>

        <div className="mt-6 flex gap-3">
          {editing && (
            <Button type="button" variant="soft-danger" onClick={remove} aria-label="Eliminar movimiento" className="px-4">
              <Trash2 size={18} />
            </Button>
          )}
          <Button type="submit" disabled={!valid} className="flex-1">
            {editing ? 'Guardar cambios' : 'Guardar'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

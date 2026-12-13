import { useEffect, useState } from 'react'
import { Hourglass, PiggyBank, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import { Card, LinkButton } from '../../components/Card'
import { useCelebrate } from '../../components/Confetti'
import { EmptyState } from '../../components/EmptyState'
import { ProgressBar } from '../../components/ProgressBar'
import { Button, inputCls, Label, Modal, useConfirm, useToast } from '../../components/ui'
import { addDays, diffDays, fromKey, WEEKDAY_LETTERS, weekDays } from '../../lib/date'
import { formatMoneyShort, parseAmount } from '../../lib/money'
import type { SavingsGoal, Wish } from '../../lib/types'
import { useApp } from '../../state/AppContext'
import { DepositSheet, SavingSheet } from './SavingsSheets'

/**
 * Dinero sin hojas de cálculo: el banco ya te dice en qué gastas.
 * Aquí trabajas tu relación con el dinero: ahorrar para lo que te ilusiona,
 * días sin gastar y frenar los caprichos con la regla de la espera.
 */
export function MoneyPanel() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
      <div className="space-y-4">
        <MoneyHero />
        <NoSpendCard />
      </div>
      <div className="space-y-4">
        <SavingsCard />
        <WishlistCard />
      </div>
    </div>
  )
}

function MoneyHero() {
  const { data } = useApp()
  const saved = data.savings.reduce((s, x) => s + x.saved, 0)
  const resisted = data.wishes.filter((w) => w.status === 'skipped').reduce((s, w) => s + w.price, 0)
  return (
    <section className="relative animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-lavender via-lavender to-accent-deep p-6 text-white shadow-[0_20px_50px_-20px_var(--color-lavender)]">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15" />
      <p className="relative text-[13px] font-semibold opacity-85">Ahorrado para tus sueños</p>
      <p className="relative mt-1 text-[40px] font-extrabold leading-none tracking-tight tabular-nums">{formatMoneyShort(saved)}</p>
      <div className="relative mt-5 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-white/15 px-3 py-2.5 backdrop-blur-sm">
          <p className="text-[11px] opacity-85">Caprichos evitados</p>
          <p className="text-[17px] font-bold tabular-nums">{formatMoneyShort(resisted)}</p>
        </div>
        <div className="rounded-2xl bg-white/15 px-3 py-2.5 backdrop-blur-sm">
          <p className="text-[11px] opacity-85">Días sin gastar</p>
          <p className="text-[17px] font-bold tabular-nums">{data.noSpend.length}</p>
        </div>
      </div>
    </section>
  )
}

/* ---------- Días sin gastar ---------- */

function NoSpendCard() {
  const { data, today, actions } = useApp()
  const celebrate = useCelebrate()
  const week = weekDays(today)
  const todayDone = data.noSpend.includes(today)
  const monthCount = data.noSpend.filter((d) => d.slice(0, 7) === today.slice(0, 7)).length
  let streak = 0
  for (let d = todayDone ? today : addDays(today, -1); data.noSpend.includes(d); d = addDays(d, -1)) streak++

  return (
    <Card eyebrow="NO-SPEND DAYS" title="Días sin gastar" icon={<ShieldCheck size={19} />} right={streak > 1 && <span className="text-[13px] font-bold text-orange-400">🔥 {streak}</span>}>
      <p className="-mt-1 mb-3 text-[13px] text-muted">Cada día que no gastas nada (fuera de lo fijo) es una pequeña victoria. Este mes llevas <b className="text-ink">{monthCount}</b>.</p>
      <div className="flex justify-between gap-1">
        {week.map((d, i) => {
          const on = data.noSpend.includes(d)
          const future = d > today
          return (
            <button
              key={d}
              disabled={future}
              onClick={() => actions.toggleNoSpend(d)}
              aria-pressed={on}
              aria-label={`Día sin gastar ${d}`}
              className="flex flex-1 flex-col items-center gap-1 rounded-2xl py-1.5 disabled:opacity-30"
            >
              <span className={`text-[11px] font-bold ${d === today ? 'text-lavender-dark' : 'text-muted'}`}>{WEEKDAY_LETTERS[i]}</span>
              <span className={`grid h-9 w-9 place-items-center rounded-full text-[13px] font-bold transition ${on ? 'animate-pop bg-mint text-white' : 'border-2 border-dashed border-lavender/30 text-ink'}`}>
                {on ? '✓' : fromKey(d).getDate()}
              </span>
            </button>
          )
        })}
      </div>
      <Button
        variant={todayDone ? 'ghost' : 'primary'}
        className="mt-3 w-full"
        onClick={() => {
          if (!todayDone) celebrate()
          actions.toggleNoSpend()
        }}
      >
        {todayDone ? '✓ Hoy no has gastado nada' : '🧘 Hoy no he gastado nada'}
      </Button>
    </Card>
  )
}

/* ---------- Huchas ---------- */

function SavingsCard() {
  const { data } = useApp()
  const [savingSheet, setSavingSheet] = useState<{ saving: SavingsGoal | null } | null>(null)
  const [deposit, setDeposit] = useState<SavingsGoal | null>(null)
  return (
    <Card eyebrow="SAVINGS" title="Huchas" icon={<PiggyBank size={19} />} right={<LinkButton onClick={() => setSavingSheet({ saving: null })}>+ Nueva</LinkButton>}>
      {data.savings.length === 0 ? (
        <EmptyState icon={<PiggyBank size={20} />} title="Ahorra para algo que te ilusione" text="Un viaje, un fondo de emergencia, tu primer coche…" />
      ) : (
        <ul className="space-y-3">
          {data.savings.map((s) => {
            const pct = s.saved / s.target
            const done = pct >= 1
            return (
              <li key={s.id} className="rounded-2xl bg-cream p-3.5">
                <div className="flex items-center gap-3">
                  <button onClick={() => setSavingSheet({ saving: s })} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Editar hucha ${s.name}`}>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface text-2xl">{s.emoji}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold text-ink">{s.name}</span>
                      <span className="text-[12px] tabular-nums text-muted">
                        {formatMoneyShort(s.saved)} de {formatMoneyShort(s.target)} · {Math.min(100, Math.round(pct * 100))}%
                      </span>
                    </span>
                  </button>
                  {done ? (
                    <span className="shrink-0 rounded-full bg-mint-soft px-3 py-1.5 text-[12px] font-bold text-mint-dark">¡Conseguido! 🎉</span>
                  ) : (
                    <button onClick={() => setDeposit(s)} className="shrink-0 rounded-xl bg-surface px-3 py-2 text-[13px] font-semibold text-lavender-dark shadow-sm transition hover:bg-lilac active:scale-95">
                      + Aportar
                    </button>
                  )}
                </div>
                <div className="mt-3">
                  <ProgressBar value={pct} label={`Progreso de ${s.name}`} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <SavingSheet open={!!savingSheet} saving={savingSheet?.saving} onClose={() => setSavingSheet(null)} />
      <DepositSheet saving={deposit} onClose={() => setDeposit(null)} />
    </Card>
  )
}

/* ---------- Lista de deseos (regla de la espera) ---------- */

function WishlistCard() {
  const { data, today, actions } = useApp()
  const celebrate = useCelebrate()
  const toast = useToast()
  const confirm = useConfirm()
  const [adding, setAdding] = useState(false)
  const [showPast, setShowPast] = useState(false)
  const waiting = data.wishes.filter((w) => w.status === 'waiting')
  const past = data.wishes.filter((w) => w.status !== 'waiting')

  const decide = (w: Wish, status: Wish['status']) => {
    actions.decideWish(w.id, status)
    if (status === 'skipped') {
      celebrate()
      toast({ emoji: '🛡️', message: `¡${formatMoneyShort(w.price)} que se quedan en tu bolsillo!` })
    }
  }

  return (
    <Card eyebrow="WISHLIST" title="Antes de comprar, espera" icon={<Hourglass size={19} />} right={<LinkButton onClick={() => setAdding(true)}>+ Deseo</LinkButton>}>
      <p className="-mt-1 mb-3 text-[13px] text-muted">¿Te apetece algo? Apúntalo y espera unos días. Si cuando acabe la espera aún lo quieres, cómpralo sin culpa.</p>
      {waiting.length === 0 ? (
        <button onClick={() => setAdding(true)} className="w-full rounded-2xl border-2 border-dashed border-lavender/30 px-4 py-4 text-center text-[13px] font-semibold text-lavender-dark transition hover:border-lavender/60 hover:bg-lilac/30">
          + Apunta tu próximo capricho
        </button>
      ) : (
        <ul className="space-y-2">
          {waiting.map((w) => {
            const left = w.waitDays - diffDays(w.createdOn, today)
            const ready = left <= 0
            return (
              <li key={w.id} className="rounded-2xl bg-cream p-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface text-2xl">{w.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-ink">{w.name}</p>
                    <p className="text-[12px] text-muted">
                      {formatMoneyShort(w.price)} · {ready ? <b className="text-lavender-dark">¡Ya puedes decidir!</b> : `quedan ${left} ${left === 1 ? 'día' : 'días'} de espera`}
                    </p>
                  </div>
                  <button
                    onClick={async () => (await confirm({ title: '¿Borrar este deseo?', confirmLabel: 'Borrar', danger: true })) && actions.deleteWish(w.id)}
                    title="Borrar"
                    className="rounded-full p-1.5 text-muted hover:bg-rose-50 hover:text-rose-500"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                {ready ? (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button variant="ghost" className="h-10 bg-surface text-[13px]" onClick={() => decide(w, 'bought')}>
                      Lo compro
                    </Button>
                    <Button className="h-10 text-[13px]" onClick={() => decide(w, 'skipped')}>
                      Ya no lo quiero
                    </Button>
                  </div>
                ) : (
                  <div className="mt-3">
                    <ProgressBar value={(w.waitDays - left) / w.waitDays} label="Tiempo de espera" />
                    <button onClick={() => decide(w, 'skipped')} className="mt-2 text-[12px] font-semibold text-lavender-dark">
                      Ya se me ha pasado, descartar
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {past.length > 0 && (
        <button onClick={() => setShowPast(!showPast)} className="mt-3 w-full text-center text-[12px] font-semibold text-muted">
          {showPast ? 'Ocultar decididos' : `Ver decididos (${past.length})`}
        </button>
      )}
      {showPast && (
        <ul className="mt-2 space-y-1">
          {past.map((w) => (
            <li key={w.id} className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-[13px]">
              <span>{w.emoji}</span>
              <span className={`flex-1 truncate ${w.status === 'skipped' ? 'text-muted line-through' : 'text-ink'}`}>{w.name}</span>
              <span className={`text-[12px] font-bold ${w.status === 'skipped' ? 'text-mint-dark' : 'text-muted'}`}>{w.status === 'skipped' ? `+${formatMoneyShort(w.price)} ahorrados` : 'comprado'}</span>
            </li>
          ))}
        </ul>
      )}
      <WishSheet open={adding} onClose={() => setAdding(false)} />
    </Card>
  )
}

const WISH_EMOJIS = ['🛍️', '👟', '👗', '📱', '🎧', '💻', '🎮', '⌚', '📚', '🪴', '💄', '🍔']

function WishSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { actions } = useApp()
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [emoji, setEmoji] = useState(WISH_EMOJIS[0])
  const [wait, setWait] = useState(7)
  useEffect(() => {
    if (!open) return
    setName('')
    setPrice('')
    setEmoji(WISH_EMOJIS[0])
    setWait(7)
  }, [open])
  const cents = price.trim() ? parseAmount(price) : 0
  const valid = name.trim() && cents !== null

  return (
    <Modal open={open} onClose={onClose} title="Nuevo deseo">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          actions.addWish(name, emoji, cents ?? 0, wait)
          onClose()
        }}
      >
        <Label>¿Qué te quieres comprar?</Label>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Unas zapatillas nuevas" className={inputCls} autoFocus />
        <div className="mt-3 grid grid-cols-6 gap-1.5">
          {WISH_EMOJIS.map((e) => (
            <button type="button" key={e} onClick={() => setEmoji(e)} className={`grid aspect-square place-items-center rounded-xl text-xl ${emoji === e ? 'bg-lilac ring-2 ring-lavender' : 'hover:bg-cream'}`}>
              {e}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <Label>Precio aproximado (€)</Label>
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="80" className={inputCls} />
          {cents === null && <p className="mt-1 text-[12px] text-rose-500">Escribe un importe válido, por ejemplo 79,99</p>}
        </div>
        <div className="mt-4">
          <Label>¿Cuánto esperas antes de decidir?</Label>
          <div className="grid grid-cols-4 gap-2">
            {[3, 7, 14, 30].map((d) => (
              <button type="button" key={d} onClick={() => setWait(d)} className={`rounded-2xl py-2.5 text-[13px] font-bold transition ${wait === d ? 'bg-lavender text-white' : 'bg-cream text-ink hover:bg-lilac/60'}`}>
                {d} días
              </button>
            ))}
          </div>
        </div>
        <Button type="submit" className="mt-5 w-full" disabled={!valid}>
          <Sparkles size={16} /> Empezar la espera
        </Button>
      </form>
    </Modal>
  )
}

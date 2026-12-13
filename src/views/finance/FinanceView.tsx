import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, PiggyBank, Plus, Receipt, Wallet } from 'lucide-react'
import { Card, LinkButton, PageTitle } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { ProgressBar } from '../../components/ProgressBar'
import { Button, inputCls } from '../../components/ui'
import { addMonths, daysInMonth, formatDay, formatMonth, monthName, monthOf } from '../../lib/date'
import { categoryOf, formatMoney, formatMoneyShort, parseAmount } from '../../lib/money'
import { monthSummary } from '../../lib/stats'
import type { SavingsGoal } from '../../lib/types'
import { useApp } from '../../state/AppContext'
import { DepositSheet, SavingSheet } from './SavingsSheets'
import { TransactionSheet, type TxSheetState } from './TransactionSheet'

export function FinanceView() {
  const { data, today } = useApp()
  const current = monthOf(today)
  const [month, setMonth] = useState(current)
  const [txSheet, setTxSheet] = useState<TxSheetState>(null)
  const [savingSheet, setSavingSheet] = useState<{ saving: SavingsGoal | null } | null>(null)
  const [deposit, setDeposit] = useState<SavingsGoal | null>(null)

  const m = monthSummary(data, month)
  const isCurrent = month === current

  // Movimientos agrupados por día (más recientes primero).
  const byDay = new Map<string, typeof m.txs>()
  for (const t of [...m.txs].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))) {
    byDay.set(t.date, [...(byDay.get(t.date) ?? []), t])
  }

  return (
    <>
      <PageTitle title="Dinero" subtitle="Tu dinero, claro y bajo control." />

      <div className="mb-4 flex items-center justify-between">
        <button onClick={() => setMonth(addMonths(month, -1))} aria-label="Mes anterior" className="grid h-10 w-10 place-items-center rounded-full bg-surface text-ink shadow-sm transition hover:bg-lilac/60">
          <ChevronLeft size={18} />
        </button>
        <p className="text-[15px] font-bold text-ink">{formatMonth(month)}</p>
        <button
          onClick={() => setMonth(addMonths(month, 1))}
          disabled={isCurrent}
          aria-label="Mes siguiente"
          className="grid h-10 w-10 place-items-center rounded-full bg-surface text-ink shadow-sm transition hover:bg-lilac/60 disabled:opacity-30"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          {/* Balance */}
          <section className="relative animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-lavender via-lavender to-accent-deep p-6 text-white shadow-[0_20px_40px_-20px_rgba(139,108,240,0.8)]">
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15" />
            <div className="pointer-events-none absolute -bottom-16 right-10 h-32 w-32 rounded-full bg-white/10" />
            <p className="text-[13px] font-semibold text-white/80">Balance de {monthName(month)}</p>
            <p className="mt-1 text-[40px] font-extrabold leading-none tracking-tight tabular-nums">{formatMoney(m.balance)}</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/15 px-3 py-2.5 backdrop-blur-sm">
                <p className="flex items-center gap-1 text-[12px] text-white/80">
                  <ArrowUpRight size={14} /> Ingresos
                </p>
                <p className="text-lg font-bold tabular-nums">{formatMoneyShort(m.income)}</p>
              </div>
              <div className="rounded-2xl bg-white/15 px-3 py-2.5 backdrop-blur-sm">
                <p className="flex items-center gap-1 text-[12px] text-white/80">
                  <ArrowDownRight size={14} /> Gastos
                </p>
                <p className="text-lg font-bold tabular-nums">{formatMoneyShort(m.expense)}</p>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3">
            <Button variant="dark" onClick={() => setTxSheet({ type: 'expense' })}>
              <Plus size={18} strokeWidth={2.5} /> Gasto
            </Button>
            <Button variant="ghost" className="bg-mint-soft text-mint-dark hover:bg-mint/25" onClick={() => setTxSheet({ type: 'income' })}>
              <Plus size={18} strokeWidth={2.5} /> Ingreso
            </Button>
          </div>

          <BudgetCard spent={m.expense} isCurrent={isCurrent} daysLeft={isCurrent ? daysInMonth(month).length - Number(today.slice(8)) + 1 : 0} />

          <Card eyebrow="GASTOS" title="¿En qué se va?" icon={<Receipt size={19} />}>
            {m.categories.length === 0 ? (
              <EmptyState icon={<Receipt size={20} />} title="Sin gastos este mes" text="Cuando añadas gastos verás aquí el reparto por categorías." />
            ) : (
              <ul className="space-y-3">
                {m.categories.map(({ id, amount }) => {
                  const c = categoryOf('expense', id)
                  const pct = amount / m.expense
                  return (
                    <li key={id}>
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-[14px]">
                        <span className="flex items-center gap-2 font-medium text-ink">
                          <span className="text-lg">{c.emoji}</span>
                          {c.label}
                        </span>
                        <span className="tabular-nums text-ink">
                          {formatMoneyShort(amount)} <span className="text-[12px] text-muted">· {Math.round(pct * 100)}%</span>
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-lilac/50">
                        <div className="h-full rounded-full bg-lavender transition-[width] duration-700" style={{ width: `${Math.max(2, pct * 100)}%` }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card eyebrow="SAVINGS" title="Huchas" icon={<PiggyBank size={19} />} right={<LinkButton onClick={() => setSavingSheet({ saving: null })}>+ Nueva</LinkButton>}>
            {data.savings.length === 0 ? (
              <EmptyState icon={<PiggyBank size={20} />} title="Ahorra para algo que te ilusione" text="Un viaje, un fondo de emergencia, un capricho…" />
            ) : (
              <ul className="space-y-3">
                {data.savings.map((s) => {
                  const pct = s.saved / s.target
                  return (
                    <li key={s.id} className="rounded-2xl bg-cream p-3.5">
                      <div className="flex items-center gap-3">
                        <button onClick={() => setSavingSheet({ saving: s })} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Editar hucha ${s.name}`}>
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface text-2xl">{s.emoji}</span>
                          <span className="min-w-0">
                            <span className="block truncate text-[15px] font-semibold text-ink">{s.name}</span>
                            <span className="text-[12px] tabular-nums text-muted">
                              {formatMoneyShort(s.saved)} de {formatMoneyShort(s.target)}
                            </span>
                          </span>
                        </button>
                        <button
                          onClick={() => setDeposit(s)}
                          className="shrink-0 rounded-xl bg-surface px-3 py-2 text-[13px] font-semibold text-lavender-dark shadow-sm transition hover:bg-lilac active:scale-95"
                        >
                          + Aportar
                        </button>
                      </div>
                      <div className="mt-3">
                        <ProgressBar value={pct} label={`Progreso de ${s.name}`} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card eyebrow="MOVEMENTS" title="Movimientos" icon={<Wallet size={19} />}>
            {byDay.size === 0 ? (
              <EmptyState icon={<Wallet size={20} />} title="Nada por aquí todavía" text={isCurrent ? 'Apunta tu primer gasto: solo te llevará 5 segundos.' : 'No hay movimientos este mes.'} />
            ) : (
              <div className="space-y-4">
                {[...byDay.entries()].map(([day, txs]) => (
                  <div key={day}>
                    <p className="mb-1 px-1 text-[11px] font-bold tracking-[0.12em] text-muted">{formatDay(day, today).toUpperCase()}</p>
                    <ul>
                      {txs.map((t) => {
                        const c = categoryOf(t.type, t.category)
                        return (
                          <li key={t.id}>
                            <button
                              onClick={() => setTxSheet({ type: t.type, tx: t })}
                              className="flex w-full items-center gap-3 rounded-2xl px-1 py-2 text-left transition hover:bg-cream"
                              aria-label={`Editar ${c.label} ${formatMoney(t.amount)}`}
                            >
                              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cream text-lg">{c.emoji}</span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[14px] font-semibold text-ink">{t.note || c.label}</span>
                                {t.note && <span className="block truncate text-[12px] text-muted">{c.label}</span>}
                              </span>
                              <span className={`shrink-0 text-[15px] font-bold tabular-nums ${t.type === 'income' ? 'text-mint-dark' : 'text-ink'}`}>
                                {t.type === 'income' ? '+' : '−'}
                                {formatMoney(t.amount)}
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <TransactionSheet state={txSheet} onClose={() => setTxSheet(null)} />
      <SavingSheet open={!!savingSheet} saving={savingSheet?.saving} onClose={() => setSavingSheet(null)} />
      <DepositSheet saving={deposit} onClose={() => setDeposit(null)} />
    </>
  )
}

function BudgetCard({ spent, isCurrent, daysLeft }: { spent: number; isCurrent: boolean; daysLeft: number }) {
  const { data, actions } = useApp()
  const budget = data.settings.monthlyBudget
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState('')
  const cents = parseAmount(value)

  const form = (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (cents === null) return
        actions.updateSettings({ monthlyBudget: cents })
        setEditing(false)
      }}
    >
      <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" placeholder="Ej.: 900" aria-label="Presupuesto mensual en euros" className={inputCls} />
      <Button type="submit" disabled={cents === null} className="shrink-0">
        Guardar
      </Button>
    </form>
  )

  if (!budget || editing) {
    return (
      <Card>
        <p className="text-[15px] font-bold text-ink">{budget ? 'Cambiar presupuesto' : '🎯 Ponte un presupuesto mensual'}</p>
        <p className="mb-3 mt-0.5 text-[13px] text-muted">Te diremos cuánto puedes gastar cada día para llegar a fin de mes.</p>
        {editing || !budget ? form : null}
        {budget > 0 && (
          <button onClick={() => setEditing(false)} className="mt-2 text-[12px] font-semibold text-muted hover:text-ink">
            Cancelar
          </button>
        )}
      </Card>
    )
  }

  const left = budget - spent
  const over = left < 0
  return (
    <Card>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <p className="text-[13px] text-muted">Presupuesto del mes</p>
          <p className="text-[15px] font-bold tabular-nums text-ink">
            {formatMoneyShort(spent)} <span className="font-medium text-muted">de {formatMoneyShort(budget)}</span>
          </p>
        </div>
        <LinkButton
          onClick={() => {
            setValue((budget / 100).toString().replace('.', ','))
            setEditing(true)
          }}
        >
          Editar
        </LinkButton>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-lilac/60">
        <div
          className={`h-full rounded-full transition-[width] duration-700 ${over ? 'bg-rose-400' : spent / budget > 0.85 ? 'bg-amber-400' : 'bg-mint'}`}
          style={{ width: `${Math.min(100, (spent / budget) * 100)}%` }}
        />
      </div>
      <p className={`mt-3 text-[13px] font-medium ${over ? 'text-rose-500' : 'text-ink'}`}>
        {over
          ? `Te has pasado ${formatMoneyShort(-left)} 😬`
          : isCurrent
            ? `Te quedan ${formatMoneyShort(left)} · unos ${formatMoneyShort(Math.floor(left / Math.max(1, daysLeft)))} al día hasta fin de mes`
            : `Te sobraron ${formatMoneyShort(left)} 🎉`}
      </p>
    </Card>
  )
}

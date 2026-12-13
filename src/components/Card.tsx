import type { ReactNode } from 'react'

export function Card({
  eyebrow,
  title,
  right,
  icon,
  children,
  className = '',
}: {
  eyebrow?: string
  title?: string
  right?: ReactNode
  icon?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={`animate-fade-up rounded-[28px] card-shadow border border-black/[0.04] bg-surface p-5 shadow-[0_1px_2px_rgba(39,39,42,0.04),0_8px_24px_-12px_rgba(39,39,42,0.08)] sm:p-6 ${className}`}
    >
      {(title || eyebrow) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {icon && <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-lilac text-lavender-dark">{icon}</div>}
            <div className="min-w-0">
              {eyebrow && <p className="text-[11px] font-bold tracking-[0.16em] text-lavender">{eyebrow}</p>}
              {title && <h2 className="text-lg font-bold leading-tight text-ink">{title}</h2>}
            </div>
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  )
}

export function Pill({ children, success }: { children: ReactNode; success?: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold tabular-nums transition-colors ${success ? 'bg-mint-soft text-mint-dark' : 'bg-lilac/70 text-lavender-dark'}`}
    >
      {children}
    </span>
  )
}

export function LinkButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold text-lavender-dark transition hover:bg-lilac/60">
      {children}
    </button>
  )
}

/** Título de página para cada pestaña. */
export function PageTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex animate-fade-up items-end justify-between gap-3">
      <div>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-ink sm:text-[32px]">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[14px] text-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

import type { ReactNode } from 'react'

/** Anillo de progreso (0–1). */
export function Ring({
  value,
  size = 120,
  stroke = 12,
  children,
  track = 'var(--color-lilac)',
  color,
}: {
  value: number
  size?: number
  stroke?: number
  children?: ReactNode
  track?: string
  color?: string
}) {
  const v = Math.min(1, Math.max(0, value))
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const complete = v >= 1
  const id = `ring-${size}-${stroke}`
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--color-lavender-light)' }} />
            <stop offset="1" style={{ stopColor: 'var(--color-accent-deep)' }} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: track }} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          style={{ stroke: color ?? (complete ? 'var(--color-mint)' : `url(#${id})`), transition: 'stroke-dashoffset 0.7s cubic-bezier(0.2, 0.8, 0.2, 1), stroke 0.3s' }}
        />
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center">{children}</div>}
    </div>
  )
}

import { addDays, formatShort, WEEKDAY_LETTERS, weekStart } from '../lib/date'
import type React from 'react'
import type { DateKey } from '../lib/types'

/**
 * Mapa de calor por semanas (columnas) y días (filas, lunes arriba).
 * `value(day)`: 0–1 = intensidad, null = no aplica.
 */
export function Heatmap({
  today,
  weeks = 15,
  value,
  title,
  legend,
}: {
  today: DateKey
  weeks?: number
  /** Leyenda propia (por defecto, escala de "menos" a "más"). */
  legend?: React.ReactNode
  value: (day: DateKey) => number | null
  title: (day: DateKey) => string
}) {
  const start = addDays(weekStart(today), -7 * (weeks - 1))
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)))

  const color = (v: number | null, future: boolean) => {
    if (future) return 'bg-transparent'
    if (v === null) return 'bg-black/[0.03]'
    if (v <= 0) return 'bg-lilac/60'
    if (v < 0.34) return 'bg-lavender/35'
    if (v < 0.67) return 'bg-lavender/65'
    return 'bg-lavender'
  }

  return (
    <div>
      <div className="flex gap-[3px]">
        <div className="mr-1 flex flex-col gap-[3px]">
          {WEEKDAY_LETTERS.map((l, i) => (
            <span key={l} className="grid aspect-square w-3 place-items-center text-[9px] font-semibold text-muted/80">
              {i % 2 === 0 ? l : ''}
            </span>
          ))}
        </div>
        {cols.map((col) => (
          <div key={col[0]} className="flex flex-1 flex-col gap-[3px]">
            {col.map((day) => {
              const future = day > today
              const v = future ? null : value(day)
              return (
                <div
                  key={day}
                  title={future ? undefined : title(day)}
                  className={`aspect-square w-full rounded-[4px] ${color(v, future)} ${day === today ? 'ring-2 ring-lavender-dark/60 ring-offset-1' : ''}`}
                />
              )
            })}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
        <span>{formatShort(start)}</span>
        {legend ?? <span className="flex items-center gap-1">
          Menos
          <span className="h-2.5 w-2.5 rounded-[3px] bg-lilac/60" />
          <span className="h-2.5 w-2.5 rounded-[3px] bg-lavender/35" />
          <span className="h-2.5 w-2.5 rounded-[3px] bg-lavender/65" />
          <span className="h-2.5 w-2.5 rounded-[3px] bg-lavender" />
          Más
        </span>}
      </div>
    </div>
  )
}

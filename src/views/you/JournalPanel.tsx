import { useState } from 'react'
import { BookHeart, Check, ChevronLeft, ChevronRight, Heart } from 'lucide-react'
import { Card } from '../../components/Card'
import { MoodPicker } from '../../components/MoodPicker'
import { inputCls } from '../../components/ui'
import { MOODS } from '../../lib/areas'
import { addDays, addMonths, daysInMonth, dow, formatDay, formatMonth, fromKey, monthOf, WEEKDAY_LETTERS } from '../../lib/date'
import type { DateKey } from '../../lib/types'
import { useApp } from '../../state/AppContext'

const MOOD_BG: Record<number, string> = {
  1: 'bg-rose-200',
  2: 'bg-orange-200',
  3: 'bg-amber-100',
  4: 'bg-lavender-light',
  5: 'bg-mint',
}

export function JournalPanel() {
  const { data, today, actions } = useApp()
  const [day, setDay] = useState<DateKey>(today)
  const [month, setMonth] = useState(monthOf(today))
  const entry = data.journal[day]
  const gratitude = entry?.gratitude ?? ['', '', '']
  const hasContent = !!entry && (!!entry.note || entry.gratitude.some(Boolean) || !!entry.mood)

  const go = (n: number) => {
    const next = addDays(day, n)
    if (next > today) return
    setDay(next)
    setMonth(monthOf(next))
  }

  const days = daysInMonth(month)
  const lead = dow(days[0])
  const moods = days.map((d) => data.journal[d]?.mood).filter(Boolean) as number[]
  const avg = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : 0

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <button onClick={() => go(-1)} aria-label="Día anterior" className="grid h-9 w-9 place-items-center rounded-full bg-cream transition hover:bg-lilac/60">
            <ChevronLeft size={18} />
          </button>
          <div className="text-center">
            <p className="text-[15px] font-bold text-ink">{formatDay(day, today)}</p>
            {hasContent && (
              <p className="flex items-center justify-center gap-1 text-[11px] font-medium text-mint-dark">
                <Check size={12} strokeWidth={3} /> Guardado
              </p>
            )}
          </div>
          <button onClick={() => go(1)} disabled={day >= today} aria-label="Día siguiente" className="grid h-9 w-9 place-items-center rounded-full bg-cream transition hover:bg-lilac/60 disabled:opacity-30">
            <ChevronRight size={18} />
          </button>
        </div>

        <p className="mb-2 text-[13px] font-semibold text-ink">¿Cómo te sentiste?</p>
        <MoodPicker value={entry?.mood} onChange={(m) => actions.setMood(m, day)} />

        <p className="mb-2 mt-5 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
          <Heart size={14} className="text-rose-400" fill="currentColor" /> 3 cosas por las que doy gracias
        </p>
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <input
              key={`${day}-${i}`}
              value={gratitude[i] ?? ''}
              onChange={(e) => {
                const g = [...gratitude]
                g[i] = e.target.value
                actions.setJournal(day, { gratitude: g })
              }}
              maxLength={120}
              placeholder={['Un café tranquilo por la mañana…', 'Una conversación bonita…', 'Algo que salió bien…'][i]}
              aria-label={`Gratitud ${i + 1}`}
              className={inputCls}
            />
          ))}
        </div>

        <p className="mb-2 mt-5 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
          <BookHeart size={14} className="text-lavender" /> Diario
        </p>
        <textarea
          key={day}
          value={entry?.note ?? ''}
          onChange={(e) => actions.setJournal(day, { note: e.target.value })}
          rows={5}
          maxLength={2000}
          placeholder="¿Qué ha pasado hoy? ¿Qué has aprendido? Escribe sin filtros, solo lo verás tú."
          aria-label="Nota del diario"
          className={`${inputCls} resize-none leading-relaxed`}
        />
      </Card>

      <Card eyebrow="MOOD" title="Tu ánimo">
        <div className="mb-3 flex items-center justify-between">
          <button onClick={() => setMonth(addMonths(month, -1))} aria-label="Mes anterior" className="grid h-8 w-8 place-items-center rounded-full bg-cream hover:bg-lilac/60">
            <ChevronLeft size={16} />
          </button>
          <p className="text-[14px] font-bold text-ink">{formatMonth(month)}</p>
          <button
            onClick={() => setMonth(addMonths(month, 1))}
            disabled={month >= monthOf(today)}
            aria-label="Mes siguiente"
            className="grid h-8 w-8 place-items-center rounded-full bg-cream hover:bg-lilac/60 disabled:opacity-30"
          >
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAY_LETTERS.map((l) => (
            <span key={l} className="text-[10px] font-bold text-muted">
              {l}
            </span>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <span key={`e${i}`} />
          ))}
          {days.map((d) => {
            const mood = data.journal[d]?.mood
            const future = d > today
            return (
              <button
                key={d}
                disabled={future}
                onClick={() => setDay(d)}
                aria-label={`${formatDay(d, today)}${mood ? `: ${MOODS[mood - 1].label}` : ''}`}
                className={`grid aspect-square place-items-center rounded-xl text-[12px] font-semibold transition ${
                  mood ? `${MOOD_BG[mood]} text-ink` : future ? 'text-muted/30' : 'bg-cream text-muted hover:bg-lilac/50'
                } ${d === day ? 'ring-2 ring-lavender-dark ring-offset-1' : ''}`}
              >
                {mood ? MOODS[mood - 1].emoji : fromKey(d).getDate()}
              </button>
            )
          })}
        </div>
        <p className="mt-4 text-center text-[13px] text-muted">
          {moods.length ? (
            <>
              {moods.length} {moods.length === 1 ? 'día registrado' : 'días registrados'} · ánimo medio {MOODS[Math.round(avg) - 1].emoji}
            </>
          ) : (
            'Registra tu ánimo cada día y verás tu mes en colores.'
          )}
        </p>
      </Card>
    </div>
  )
}

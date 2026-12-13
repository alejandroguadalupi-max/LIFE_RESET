import { MOODS } from '../lib/areas'
import type { Mood } from '../lib/types'

export function MoodPicker({ value, onChange }: { value?: Mood; onChange: (m: Mood) => void }) {
  return (
    <div className="flex justify-between gap-1.5" role="radiogroup" aria-label="Estado de ánimo">
      {MOODS.map((m) => {
        const active = value === m.value
        return (
          <button
            key={m.value}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(m.value)}
            className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-2.5 transition-all duration-200 active:scale-95 ${
              active ? 'bg-lilac shadow-[inset_0_0_0_2px_var(--color-lavender)]' : value ? 'opacity-45 hover:opacity-100' : 'hover:bg-cream'
            }`}
          >
            <span className={`text-[28px] leading-none transition-transform duration-300 ${active ? 'scale-115' : ''}`}>{m.emoji}</span>
            <span className={`text-[11px] font-semibold ${active ? 'text-lavender-dark' : 'text-muted'}`}>{m.label}</span>
          </button>
        )
      })}
    </div>
  )
}

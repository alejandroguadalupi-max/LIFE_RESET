import type { ReactNode } from 'react'

export function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-lavender/30 bg-lilac/25 px-4 py-7 text-center">
      <div className="mb-2 grid h-11 w-11 place-items-center rounded-full bg-surface text-lavender shadow-sm">{icon}</div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mt-0.5 text-[13px] text-muted">{text}</p>
    </div>
  )
}

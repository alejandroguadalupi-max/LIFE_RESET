export function ProgressBar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  const complete = pct === 100
  return (
    <div className="flex items-center gap-3">
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-lilac/70" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${complete ? 'bg-mint' : 'bg-gradient-to-r from-lavender-light to-lavender'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`w-10 text-right text-sm font-bold tabular-nums ${complete ? 'text-mint-dark' : 'text-ink'}`}>{pct}%</span>
    </div>
  )
}

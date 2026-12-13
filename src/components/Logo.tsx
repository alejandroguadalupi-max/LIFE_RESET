export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lr-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--color-lavender-light)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-accent-deep)' }} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#lr-g)" />
      <path d="M44.5 23.5A15 15 0 1 0 47 32" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M46 15.5v9h-9" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M25.5 32.5l4.5 4.5 8.5-9" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <span className="whitespace-nowrap text-[15px] font-extrabold tracking-[0.18em] text-ink">LIFE RESET</span>
    </div>
  )
}

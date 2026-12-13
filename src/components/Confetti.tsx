import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from 'react'

const COLORS = ['#A78BFA', '#C4B5FD', '#6FCF97', '#F9A8D4', '#FCD34D', '#93C5FD']

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  rot: number
  vr: number
  shape: 0 | 1
}

const CelebrateContext = createContext<() => void>(() => {})
/** Lanza confeti (respeta "reducir movimiento" del sistema). */
export const useCelebrate = () => useContext(CelebrateContext)

export function ConfettiProvider({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const particles = useRef<Particle[]>([])
  const raf = useRef(0)

  const loop = useCallback(() => {
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    ctx.clearRect(0, 0, c.width, c.height)
    const dpr = window.devicePixelRatio || 1
    particles.current = particles.current.filter((p) => p.y < window.innerHeight + 20)
    for (const p of particles.current) {
      p.vy += 0.25
      p.vx *= 0.99
      p.x += p.vx
      p.y += p.vy
      p.rot += p.vr
      ctx.save()
      ctx.translate(p.x * dpr, p.y * dpr)
      ctx.rotate(p.rot)
      ctx.fillStyle = p.color
      if (p.shape === 0) ctx.fillRect((-p.size / 2) * dpr, (-p.size / 4) * dpr, p.size * dpr, (p.size / 2) * dpr)
      else {
        ctx.beginPath()
        ctx.arc(0, 0, (p.size / 2.5) * dpr, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
    if (particles.current.length) raf.current = requestAnimationFrame(loop)
    else ctx.clearRect(0, 0, c.width, c.height)
  }, [])

  const celebrate = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = canvas.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    c.width = window.innerWidth * dpr
    c.height = window.innerHeight * dpr
    const w = window.innerWidth
    for (let i = 0; i < 140; i++) {
      const fromLeft = i % 2 === 0
      particles.current.push({
        x: fromLeft ? -10 : w + 10,
        y: window.innerHeight * 0.65,
        vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 9),
        vy: -(9 + Math.random() * 10),
        size: 6 + Math.random() * 7,
        color: COLORS[i % COLORS.length],
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        shape: Math.random() > 0.35 ? 0 : 1,
      })
    }
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(loop)
    navigator.vibrate?.([30, 40, 30])
  }, [loop])

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  return (
    <CelebrateContext.Provider value={celebrate}>
      {children}
      <canvas ref={canvas} className="pointer-events-none fixed inset-0 z-[70] h-full w-full" aria-hidden="true" />
    </CelebrateContext.Provider>
  )
}

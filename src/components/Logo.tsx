import type { Accent } from '../lib/types'
import { useApp } from '../state/AppContext'
import ambar from '../assets/logos/logo-ambar.webp'
import esmeralda from '../assets/logos/logo-esmeralda.webp'
import grafito from '../assets/logos/logo-grafito.webp'
import lavanda from '../assets/logos/logo-lavanda.webp'
import oceano from '../assets/logos/logo-oceano.webp'
import rosa from '../assets/logos/logo-rosa.webp'

/** Una versión del logo por cada color de acento (mismo diseño, fondo y subrayado a juego). */
const LOGOS: Record<Accent, string> = { lavanda, oceano, rosa, esmeralda, ambar, grafito }

/** Logo "life reset" del color elegido. `height` en píxeles (el ancho se ajusta solo). */
export function Logo({ height = 40, className = '' }: { height?: number; className?: string }) {
  const { data } = useApp()
  const src = LOGOS[data.settings.accent] ?? lavanda
  return (
    <img
      src={src}
      alt="life reset"
      height={height}
      style={{ height, width: 'auto', borderRadius: Math.round(height * 0.28) }}
      className={`block select-none shadow-[0_6px_18px_-8px_rgba(0,0,0,0.45)] ${className}`}
      draggable={false}
    />
  )
}

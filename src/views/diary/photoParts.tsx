import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, ChevronLeft, ChevronRight, ImageOff, Loader2, Star, Trash2, X } from 'lucide-react'
import { useConfirm } from '../../components/ui'
import { formatDay } from '../../lib/date'
import { deletePhoto, usePhoto } from '../../lib/photos'
import type { DateKey } from '../../lib/types'
import { useApp } from '../../state/AppContext'

export type Viewer = { photos: string[]; index: number; day?: DateKey; editable?: boolean } | null

/** La foto existe en el diario pero no está en este dispositivo ni se pudo traer de la nube. */
export function PhotoMissing({ small }: { small?: boolean }) {
  return (
    <div className={`flex h-full w-full flex-col items-center justify-center gap-1.5 text-center text-muted ${small ? '' : 'px-6'}`}>
      <ImageOff size={small ? 18 : 26} />
      {!small && (
        <>
          <p className="text-[13px] font-semibold">Foto no disponible en este dispositivo</p>
          <p className="text-[11px]">Se ve en el dispositivo donde la hiciste. Con cuenta, se sincroniza sola.</p>
        </>
      )}
    </div>
  )
}

/** Una foto (o su estado: cargando / no disponible) que llena su contenedor. */
export function Photo({ id, className = '', small }: { id: string; className?: string; small?: boolean }) {
  const url = usePhoto(id)
  if (url) return <img src={url} alt="" loading="lazy" className={`h-full w-full object-cover ${className}`} />
  if (url === null) return <PhotoMissing small={small} />
  return (
    <div className="grid h-full w-full place-items-center">
      <Loader2 className="animate-spin text-muted" size={small ? 16 : 22} />
    </div>
  )
}

/** Visor a pantalla completa: deslizar, poner de portada y borrar. */
export function PhotoViewer({ viewer, onClose, onOpenDay }: { viewer: Viewer; onClose: () => void; onOpenDay?: (d: DateKey) => void }) {
  const { data, today, actions } = useApp()
  const confirm = useConfirm()
  const [index, setIndex] = useState(0)
  const touch = useRef<number | null>(null)
  // En modo editable las fotos salen del diario, así reflejan portada y borrados al momento.
  const photos = viewer?.editable && viewer.day ? (data.journal[viewer.day]?.photos ?? []) : (viewer?.photos ?? [])

  useEffect(() => {
    if (viewer) setIndex(viewer.index)
  }, [viewer])
  useEffect(() => {
    if (viewer && !photos.length) onClose()
    else if (index >= photos.length && photos.length) setIndex(photos.length - 1)
  }, [photos.length]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!viewer) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(photos.length - 1, i + 1))
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [viewer, photos.length, onClose])

  if (!viewer || !photos.length) return null
  const i = Math.min(index, photos.length - 1)
  const id = photos[i]
  const day = viewer.day ?? id.slice(0, 10)
  const title = data.journal[day]?.title

  const remove = async () => {
    if (!(await confirm({ title: '¿Borrar esta foto?', message: 'Se borrará de tu diario en todos tus dispositivos.', confirmLabel: 'Borrar', danger: true }))) return
    actions.removePhoto(day, id)
    void deletePhoto(id)
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex animate-fade-in flex-col bg-black text-white"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return
        const dx = e.changedTouches[0].clientX - touch.current
        if (dx < -50) setIndex(Math.min(photos.length - 1, i + 1))
        if (dx > 50) setIndex(Math.max(0, i - 1))
        touch.current = null
      }}
    >
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold">{title || formatDay(day, today)}</p>
          <p className="text-[12px] text-white/60">
            {title ? formatDay(day, today) : ''}
            {title && photos.length > 1 ? ' · ' : ''}
            {photos.length > 1 ? `${i + 1} de ${photos.length}` : ''}
          </p>
        </div>
        <button onClick={onClose} aria-label="Cerrar visor" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10">
          <X size={20} />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        <ViewerImage id={id} />
        {i > 0 && (
          <button onClick={() => setIndex(i - 1)} aria-label="Foto anterior" className="absolute left-3 grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur">
            <ChevronLeft size={20} />
          </button>
        )}
        {i < photos.length - 1 && (
          <button onClick={() => setIndex(i + 1)} aria-label="Foto siguiente" className="absolute right-3 grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur">
            <ChevronRight size={20} />
          </button>
        )}
      </div>
      <div className="flex justify-center gap-2 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        {viewer.editable && i > 0 && (
          <button onClick={() => actions.setCover(day, id)} className="flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-[13px] font-semibold">
            <Star size={15} /> Poner de portada
          </button>
        )}
        {viewer.editable && (
          <button onClick={remove} className="flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-[13px] font-semibold">
            <Trash2 size={15} /> Borrar
          </button>
        )}
        {onOpenDay && (
          <button
            onClick={() => {
              onClose()
              onOpenDay(day)
            }}
            className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-black"
          >
            <BookOpen size={15} /> Ver ese día
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}

function ViewerImage({ id }: { id: string }) {
  const url = usePhoto(id)
  if (url) return <img src={url} alt="" className="max-h-full max-w-full object-contain" />
  if (url === null) return <p className="px-8 text-center text-[14px] text-white/70">Foto no disponible en este dispositivo</p>
  return <Loader2 className="animate-spin text-white/60" />
}


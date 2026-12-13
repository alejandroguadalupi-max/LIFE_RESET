import type { LifeEvent } from './types'

/**
 * Fechas importantes → calendario del móvil (.ics) con alarmas.
 * Una web no puede mandar avisos con la app cerrada sin un servidor de notificaciones;
 * el calendario del teléfono sí, y además funciona igual en iPhone, Android y ordenador.
 */

const esc = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
const ymd = (k: string) => k.replace(/-/g, '')
const nextDay = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  const dt = new Date(y, m - 1, d + 1)
  return `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}`
}

/** Alarmas: una semana antes, el día antes y el mismo día (a las 9:00). */
const ALARMS: { trigger: string; text: (e: LifeEvent) => string }[] = [
  { trigger: '-P6DT15H', text: (e) => `Dentro de una semana: ${e.title}` },
  { trigger: '-PT15H', text: (e) => `Mañana: ${e.title}` },
  { trigger: 'PT9H', text: (e) => `Hoy: ${e.title}` },
]

function vevent(e: LifeEvent, stamp: string) {
  const lines = [
    'BEGIN:VEVENT',
    `UID:${e.id}@life-reset`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(e.date)}`,
    `DTEND;VALUE=DATE:${nextDay(e.date)}`,
    `SUMMARY:${esc(`${e.emoji} ${e.title}`)}`,
    'DESCRIPTION:Guardado desde LIFE RESET',
    'TRANSP:TRANSPARENT',
  ]
  if (e.yearly) lines.push('RRULE:FREQ=YEARLY')
  for (const a of ALARMS) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(a.text(e))}`, `TRIGGER;RELATED=START:${a.trigger}`, 'END:VALARM')
  lines.push('END:VEVENT')
  return lines
}

export function buildIcs(events: LifeEvent[]): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LIFE RESET//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...events.flatMap((e) => vevent(e, stamp)), 'END:VCALENDAR']
  return lines.join('\r\n') + '\r\n'
}

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Abre el .ics: en iPhone sale "Añadir al calendario"; en Android y ordenador se descarga y se abre con el calendario. */
export function addToCalendar(events: LifeEvent[], name = 'fechas-life-reset') {
  if (!events.length) return
  const ics = buildIcs(events)
  if (isIOS()) {
    window.location.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`
    return
  }
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

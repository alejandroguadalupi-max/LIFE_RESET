import { diffDays } from './date'
import type { DateKey } from './types'

/**
 * Misión del día: algo pequeño que hacer en la vida real, lejos de la pantalla.
 * Es la misma para todo el mundo cada día (así en la liga todos hacéis lo mismo).
 */
export interface Mission {
  id: string
  emoji: string
  title: string
  hint: string
}

export const MISSIONS: Mission[] = [
  { id: 'paseo-sin-movil', emoji: '🚶', title: 'Pasea 20 minutos sin el móvil', hint: 'Déjalo en casa o en el fondo de la mochila. Solo tú y la calle.' },
  { id: 'llamada', emoji: '📞', title: 'Llama a alguien en vez de escribirle', hint: 'Una llamada de 5 minutos vale más que 50 mensajes.' },
  { id: 'cena-sin-pantallas', emoji: '🍽️', title: 'Come o cena sin ninguna pantalla delante', hint: 'Ni móvil, ni tele, ni ordenador. Saborea lo que comes.' },
  { id: 'cama-sin-movil', emoji: '🛏️', title: 'Deja el móvil fuera del cuarto esta noche', hint: 'Usa un despertador de los de antes si hace falta.' },
  { id: 'cajon', emoji: '🗂️', title: 'Ordena un cajón o una estantería', hint: 'Solo uno. Tira o regala lo que ya no uses.' },
  { id: 'gracias', emoji: '💌', title: 'Dale las gracias a alguien por algo concreto', hint: 'En persona o por mensaje, pero que sea de verdad.' },
  { id: 'leer', emoji: '📖', title: 'Lee 20 páginas de un libro', hint: 'Papel o ebook, pero sin notificaciones.' },
  { id: 'agua', emoji: '💧', title: 'Bebe 2 litros de agua hoy', hint: 'Llena una botella por la mañana y otra por la tarde.' },
  { id: 'escaleras', emoji: '🪜', title: 'Usa las escaleras todo el día', hint: 'Nada de ascensor ni escaleras mecánicas.' },
  { id: 'cocinar', emoji: '🥗', title: 'Cocina algo sano desde cero', hint: 'Aunque sea sencillo. Nada de comida rápida hoy.' },
  { id: 'estirar', emoji: '🧘', title: '10 minutos de estiramientos', hint: 'Cuello, espalda y piernas. Sin prisa.' },
  { id: 'sin-redes-manana', emoji: '🌅', title: 'Nada de redes hasta las 12:00', hint: 'La primera hora del día es tuya, no del algoritmo.' },
  { id: 'cumplido', emoji: '😊', title: 'Haz un cumplido sincero a alguien', hint: 'A un amigo, a tu familia o a alguien que no conozcas.' },
  { id: 'naturaleza', emoji: '🌳', title: 'Pasa 15 minutos al aire libre, en un parque o en la naturaleza', hint: 'Fíjate en tres cosas que normalmente no ves.' },
  { id: 'desconocido', emoji: '👋', title: 'Habla con alguien con quien nunca hablas', hint: 'Un vecino, el de la tienda, un compañero de clase o del trabajo.' },
  { id: 'notificaciones', emoji: '🔕', title: 'Silencia las notificaciones de una app que te robe tiempo', hint: 'Si no la echas de menos en una semana, quítalas para siempre.' },
  { id: 'carta', emoji: '✉️', title: 'Escribe una nota a mano para alguien', hint: 'Un pósit, una tarjeta o una carta. Déjasela donde la vea.' },
  { id: 'flexiones', emoji: '💪', title: 'Haz 30 flexiones a lo largo del día', hint: 'En series de 5 o 10. Valen de rodillas.' },
  { id: 'aprender', emoji: '🧠', title: 'Aprende algo nuevo durante 20 minutos', hint: 'Un idioma, un instrumento, una receta… Pero aprendiendo, no viendo vídeos sin más.' },
  { id: 'dormir-pronto', emoji: '😴', title: 'Acuéstate 30 minutos antes de lo normal', hint: 'Tu yo de mañana te lo va a agradecer.' },
  { id: 'ayudar', emoji: '🤝', title: 'Ayuda a alguien sin que te lo pida', hint: 'En casa, en clase o en el trabajo. Algo pequeño cuenta.' },
  { id: 'sin-quejas', emoji: '🤐', title: 'Un día entero sin quejarte', hint: 'Cada vez que vayas a quejarte, busca algo bueno en lo mismo.' },
  { id: 'foto-bonita', emoji: '📷', title: 'Encuentra algo bonito en tu camino de hoy', hint: 'Una luz, una planta, una calle. Mírala un rato antes de hacerle la foto.' },
  { id: 'musica', emoji: '🎧', title: 'Escucha un disco entero, sin saltar canciones', hint: 'Sin hacer nada más a la vez. Solo escuchar.' },
  { id: 'limpieza-digital', emoji: '🧹', title: 'Borra 50 fotos o capturas que no necesitas', hint: 'Tu galería (y tu cabeza) estarán más ligeras.' },
  { id: 'familia', emoji: '🏡', title: 'Pasa un rato de calidad con tu familia', hint: 'Sin móviles en la mesa. Pregunta qué tal su día y escucha.' },
  { id: 'respirar', emoji: '🌬️', title: '5 minutos respirando despacio', hint: 'Inspira en 4 segundos y suelta el aire en 6. Repite.' },
  { id: 'sol', emoji: '☀️', title: 'Toma 10 minutos de luz natural por la mañana', hint: 'Despierta al cuerpo mejor que cualquier café.' },
  { id: 'sin-azucar', emoji: '🍎', title: 'Un día sin dulces ni refrescos', hint: 'Si te apetece algo dulce, fruta.' },
  { id: 'deporte', emoji: '🏃', title: 'Haz 30 minutos de deporte', hint: 'Correr, bici, gimnasio, bailar… Lo que te guste.' },
  { id: 'unfollow', emoji: '✂️', title: 'Deja de seguir 10 cuentas que no te aportan', hint: 'Si al verlas te sientes peor, fuera.' },
  { id: 'planear', emoji: '🗓️', title: 'Planea mañana antes de dormir', hint: 'Las 3 cosas más importantes, en papel o en la app.' },
  { id: 'reencuentro', emoji: '🫂', title: 'Queda con alguien a quien hace tiempo que no ves', hint: 'O al menos pon la fecha para veros.' },
  { id: 'silencio', emoji: '🤫', title: '15 minutos en silencio, sin hacer nada', hint: 'Aburrirse también es bueno para el cerebro.' },
  { id: 'regalo', emoji: '🎁', title: 'Regala algo que ya no uses', hint: 'Ropa, un libro, un juego… A alguien a quien le venga bien.' },
  { id: 'postura', emoji: '🧍', title: 'Cada vez que mires el móvil, ponte recto', hint: 'Y pregúntate: ¿de verdad quiero abrirlo ahora?' },
  { id: 'bici-andando', emoji: '🚲', title: 'Ve a algún sitio andando o en bici en vez de en coche o bus', hint: 'Aunque tardes un poco más.' },
  { id: 'dibujar', emoji: '🎨', title: 'Crea algo con las manos', hint: 'Dibujar, cocinar, montar, escribir, tocar un instrumento…' },
  { id: 'meta', emoji: '🎯', title: 'Da un paso pequeño hacia una de tus metas', hint: 'Aunque sean 10 minutos. Lo importante es moverse.' },
  { id: 'ahorrar', emoji: '🐷', title: 'Hoy, cero gastos que no sean necesarios', hint: 'Ni caprichos, ni compras por internet.' },
  { id: 'perdon', emoji: '🕊️', title: 'Arregla algo pendiente con alguien', hint: 'Una disculpa, un mensaje que no enviaste o una conversación que toca.' },
  { id: 'cuarto', emoji: '🛋️', title: 'Deja tu cuarto perfecto', hint: 'Cama hecha, ropa en su sitio, mesa despejada.' },
  { id: 'verdura', emoji: '🥦', title: 'Come verdura en las dos comidas principales', hint: 'Media plato de verde, y el resto como siempre.' },
  { id: 'pantalla-gris', emoji: '⚫', title: 'Pon la pantalla del móvil en blanco y negro', hint: 'Ajustes → Accesibilidad. Verás qué poco apetece usarlo.' },
  { id: 'abuelos', emoji: '👵', title: 'Habla con alguien mayor de tu familia', hint: 'Pregúntale por cuando tenía tu edad.' },
  { id: 'paseo-tarde', emoji: '🌇', title: 'Ve a ver el atardecer', hint: 'Desde una ventana, una terraza o la calle. Sin grabarlo.' },
  { id: 'una-cosa', emoji: '🔂', title: 'Haz una sola cosa a la vez durante una hora', hint: 'Nada de multitarea. Termina antes de empezar otra.' },
  { id: 'escribir', emoji: '✍️', title: 'Escribe una página en tu diario', hint: 'Lo que te ronde por la cabeza. Nadie lo va a leer.' },
  { id: 'voluntario', emoji: '💛', title: 'Haz algo bueno por tu barrio o por alguien que lo necesite', hint: 'Recoger algo del suelo también cuenta.' },
  { id: 'lista', emoji: '📝', title: 'Apunta 10 cosas que te hacen feliz', hint: 'Y haz al menos una de ellas hoy.' },
  { id: 'agua-fria', emoji: '🚿', title: 'Termina la ducha con 30 segundos de agua fría', hint: 'Cuesta 30 segundos y te despierta para todo el día.' },
  { id: 'sin-series', emoji: '📺', title: 'Hoy nada de series ni vídeos', hint: 'Usa ese tiempo en algo que te apetezca de verdad.' },
  { id: 'juego-mesa', emoji: '🎲', title: 'Juega a algo con otra persona, sin pantallas', hint: 'Cartas, un juego de mesa, un partido…' },
  { id: 'cuidar', emoji: '🪴', title: 'Cuida de algo vivo', hint: 'Riega una planta, saca al perro, ayuda a alguien de tu casa.' },
  { id: 'cielo', emoji: '🌙', title: 'Mira el cielo 5 minutos esta noche', hint: 'Busca la luna o una estrella. Sin móvil en la mano.' },
  { id: 'meditar', emoji: '🧘‍♀️', title: 'Medita 10 minutos', hint: 'Sentado, con los ojos cerrados, fijándote en tu respiración.' },
  { id: 'logro', emoji: '🏅', title: 'Termina algo que tenías a medias', hint: 'Una tarea, un libro, un proyecto… Táchalo de la lista.' },
  { id: 'sentadillas', emoji: '🦵', title: 'Haz 50 sentadillas a lo largo del día', hint: 'En series de 10. Por ejemplo, cada vez que vayas al baño.' },
]

const EPOCH = '2026-01-01'

/** Orden fijo y "barajado" (igual en todos los móviles) para que no se repitan seguidas parecidas. */
const ORDER = (() => {
  const idx = MISSIONS.map((_, i) => i)
  let seed = 20260101
  for (let i = idx.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648
    const j = seed % (i + 1)
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  return idx
})()

/** La misión de un día: la misma para todos ese día. */
export function missionFor(day: DateKey): Mission {
  const n = ORDER.length
  const k = ((diffDays(EPOCH, day) % n) + n) % n
  return MISSIONS[ORDER[k]]
}

/* ---------- Puntos del día en la liga (igual que en el servidor: supabase/social.sql) ---------- */

export interface DayInputs {
  habitsDone: number
  habitsDue: number
  social: number | null
  diary: boolean
  mission: boolean
}

export const POINTS = { habits: 40, mission: 30, social: 20, diary: 10 } as const

export function habitPoints(done: number, due: number) {
  if (due <= 0) return 0
  return Math.round((POINTS.habits * Math.min(done, due)) / Math.max(due, 3))
}

export function socialPoints(min: number | null) {
  if (min === null) return 0
  return min <= 30 ? 20 : min <= 60 ? 15 : min <= 120 ? 5 : 0
}

export function dayBase(x: DayInputs) {
  return habitPoints(x.habitsDone, x.habitsDue) + (x.mission ? POINTS.mission : 0) + socialPoints(x.social) + (x.diary ? POINTS.diary : 0)
}

/** Con 50 puntos o más, el día cuenta para la racha. */
export const STREAK_MIN = 50

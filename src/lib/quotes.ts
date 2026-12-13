import { dayOfYear } from './date'

const QUOTES = [
  'Pequeños pasos, grandes cambios.',
  'No tiene que ser perfecto. Solo tiene que ser hoy.',
  'La constancia gana a la motivación.',
  'Hoy es un buen día para empezar de nuevo.',
  'Hazlo por tu yo de dentro de un año.',
  'Un hábito a la vez. Un día a la vez.',
  'La disciplina es elegir lo que quieres de verdad.',
  'Tu futuro se construye en lo que haces hoy.',
  'Menos ruido, más intención.',
  'Progreso, no perfección.',
  'Lo que repites, te define.',
  'Empieza pequeño. Pero empieza.',
  'Cuida tus mañanas y tus días se cuidarán solos.',
  'Cada check es una promesa cumplida contigo.',
  'No cuentes los días: haz que los días cuenten.',
  'La calma también es productividad.',
  'Tu ritmo es el correcto.',
  'Hecho es mejor que perfecto.',
  'Ordena tu día, ordena tu mente.',
  'Hoy suma, aunque sea poco.',
  'Ser constante es un superpoder silencioso.',
  'Elige una cosa y hazla bien.',
  'Mereces la vida que estás construyendo.',
  'Las rachas se construyen de un día en un día.',
  'Respira. Prioriza. Avanza.',
  'Lo importante primero.',
  'Sé amable contigo mientras creces.',
  'Tu mejor versión se entrena a diario.',
  'Un pequeño reset puede cambiarlo todo.',
  'Hoy también cuenta.',
]

export function quoteOfTheDay(now: Date): string {
  return QUOTES[dayOfYear(now) % QUOTES.length]
}

# LIFE RESET

> Your life, one reset at a time.
> Organiza tu vida en 5 minutos al día.

Web app para organizar toda tu vida desde el móvil: hábitos, tareas, metas, dinero, diario y progreso. Funciona desde un enlace, sin instalar nada ni crear cuenta. Los datos se guardan automáticamente en el navegador.

**Tecnología:** React 19 · TypeScript · Vite · Tailwind CSS 4 · Lucide Icons. Sin backend ni servicios de pago. ~103 KB comprimido.

---

## Qué incluye

| Pestaña | Contenido |
|---|---|
| **Hoy** | Saludo y frase del día · **puntuación del día** (anillo con hábitos, tareas, agua y ánimo) · racha · hábitos que tocan hoy · tareas con ★ importantes · check-in de ánimo · contador de agua · **Modo Focus** a pantalla completa (15/25/45/60 min) · objetivos de la semana · gasto rápido |
| **Hábitos** | Semana en anillos · hábitos con emoji y **días concretos** (p. ej. L-X-V) · racha por hábito · últimos 7 días (se puede corregir un olvido) · ficha con racha, mejor racha, % de 30 días y **mapa de calor** |
| **Metas** | 3 objetivos semanales · **metas de vida** por área (salud, mente, relaciones, carrera, finanzas, ocio) con fecha límite, pasos y progreso · "Tu vida en equilibrio" |
| **Dinero** | Balance del mes · ingresos y gastos por categoría · **presupuesto mensual con "te quedan X €/día"** · desglose de gastos · **huchas** de ahorro · historial por día · navegación por meses |
| **Tú** | Racha y mejor racha · estadísticas totales · semana en barras · **descubrimientos** calculados con tus datos (p. ej. cómo cambian tus hábitos los días de buen ánimo, tu día más productivo o tu proyección de gasto) · mapa de constancia · ranking de hábitos · **diario** con 3 gratitudes y calendario de ánimo |

Además: confeti al completar el día, todos los hábitos, una meta o una hucha · deshacer al borrar tareas y movimientos · confirmación antes de borrar lo importante · ajustes (nombre, meta de agua, minutos de Focus, presupuesto) · copia de seguridad y restauración · la pestaña se guarda en la URL (el botón "atrás" del móvil funciona).

**Nada es inventado:** cada número sale de lo que el usuario ha hecho. Los descubrimientos solo aparecen cuando hay datos suficientes.

## Ejecutar en tu ordenador

Necesitas [Node.js](https://nodejs.org) 20 o superior.

```bash
npm install       # solo la primera vez
npm run dev       # abre http://localhost:5173
```

```bash
npm test          # tests de la lógica (días, rachas, finanzas, migración…)
npm run build     # versión de producción en /dist
npm run preview   # sirve /dist en local
```

**Probar en el móvil:** misma wifi, `npm run dev -- --host` y abre en el móvil la dirección "Network" que aparece.

## Publicar gratis en Vercel

**Opción A: desde GitHub (recomendada)**
1. Sube esta carpeta a un repositorio de GitHub.
2. En [vercel.com](https://vercel.com) → **Add New… → Project** → importa el repositorio.
3. Vercel detecta Vite solo (Build `npm run build`, Output `dist`). Pulsa **Deploy**.
4. Cada `git push` vuelve a publicar.

**Opción B: desde la terminal**
```bash
npm i -g vercel
vercel          # primera vez
vercel --prod   # publicar
```

**Netlify** también sirve: Build `npm run build`, Publish `dist`.

## Estructura

```
src/
  lib/
    types.ts        Modelo de datos (un único documento JSON por usuario, versión 2)
    logic.ts        Reducer con todas las acciones · cambio de día · validación · migración v1→v2
    stats.ts        Rachas, puntuación del día, resúmenes financieros, descubrimientos
    storage.ts      Adaptador de almacenamiento (hoy localStorage)
    date.ts, money.ts, areas.ts, quotes.ts
    logic.test.ts   Tests
  state/            Hook principal + contexto (guardado automático, reloj, cambio de día)
  components/       Piezas reutilizables: Card, ItemRow, Ring, Heatmap, MoodPicker, Modal, Confetti…
  views/
    today/          Pestaña Hoy (+ Modo Focus, tareas)
    habits/         Pestaña Hábitos (+ ficha de hábito)
    goals/          Pestaña Metas (objetivos semanales y metas de vida)
    finance/        Pestaña Dinero (+ movimientos, huchas)
    you/            Pestaña Tú (progreso y diario)
```

## Cómo funciona

- **Guardado automático** en `localStorage` (clave `life-reset:v1`) en cada cambio.
- **Migración:** quien usara la primera versión conserva hábitos, tareas, objetivos e historial.
- **Cambio de día:** los hábitos se guardan por fecha, así que cada día empiezan sin marcar y el historial se conserva. Las tareas hechas se limpian y las pendientes pasan al día siguiente. El agua empieza en 0. Los objetivos semanales se reinician el lunes. Se detecta aunque la app esté abierta a medianoche.
- **Racha:** días seguidos con al menos una acción: un hábito, una tarea, un objetivo, un paso de una meta, el ánimo, la meta de agua, una sesión de Focus, un movimiento o un aporte a una hucha. Si hoy aún no has hecho nada, la racha de ayer sigue viva.
- **Racha de hábito:** solo cuentan los días que ese hábito tocaba.
- **Puntuación del día:** media de las partes que aplican hoy: hábitos que tocan, tareas (si hay), agua respecto a tu meta y registro de ánimo.
- **Dinero:** importes guardados en céntimos (sin errores de redondeo) y formato español (12,50 €).

## Preparado para cuentas y base de datos

Todo pasa por la interfaz `StorageAdapter` (`src/lib/storage.ts`) y un único objeto `AppData`. Para añadir cuentas:

1. Crea un adaptador nuevo (Supabase, Firebase…) que implemente `load`, `save`, `clear` y `subscribe`.
2. Mantén `localStorage` como caché local y sincroniza en segundo plano.
3. Pásalo a `useLifeReset(miAdaptador)` en `src/state/AppContext.tsx`.

Los componentes no cambian.

## Limitaciones de esta versión

1. **Los datos viven en el navegador.** Si la persona cambia de móvil o de navegador, o borra los datos de navegación, los pierde, salvo que haya descargado una copia (Ajustes). En iPhone, Safari puede borrar datos de webs no visitadas en unos 7 días, salvo que se añadan a la pantalla de inicio.
2. **No hay sincronización** entre móvil y ordenador.
3. **No hay control de acceso:** quien tenga el enlace puede usarla.
4. **No hay recordatorios ni notificaciones.**
5. **No funciona sin conexión la primera vez** (no hay service worker).
6. **Una sola moneda (€)** y presupuesto global, no por categoría.
7. **No hay modo oscuro.**
8. **Interfaz en español** (con títulos de sección en inglés por estética).
9. **El historial detallado de hábitos se guarda ~400 días** (rachas y actividad diaria, siempre).

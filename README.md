# LIFE RESET

> Your life, one reset at a time.
> Organiza tu vida en 5 minutos al día.

Tu vida y tu progreso en una app, pensada para ayudarte a usar menos las redes sociales: hábitos diarios, tareas del día, una historia real de superación cada día, un diario con una foto cada día, metas, ahorro y fechas importantes. Funciona desde un enlace, sin instalar nada. Con cuenta (opcional), todo se guarda solo en la nube.

**Tecnología:** React 19 · TypeScript · Vite · Tailwind CSS 4 · Lucide Icons. Supabase (opcional) para cuentas, sincronización y fotos.

---

## Qué incluye

| Pestaña | Contenido |
|---|---|
| **Hoy** | Saludo · **puntuación del día** (hábitos + tareas + diario) · racha · **hábitos diarios y tareas de hoy en una sola tarjeta: deslizas a la izquierda para pasar de una a otra** · tu dosis de dopamina del día · **fechas que se acercan** (≤ 7 días) con hoja de calendario · bienestar: agua, sueño, Focus y respirar |
| **Hábitos** | Hábitos **diarios** (siempre los mismos, todos los días) · **historial completo**: un círculo por cada día del año, para todos juntos y para cada uno · racha por hábito · últimos 7 días (se puede corregir un olvido) · ficha con racha, mejor racha, % de 30 días y mapa de calor |
| **Dopamina** | **Una historia real de superación cada día** (30 historias documentadas, con fuente) con su lección y **un reto para hoy que sustituye un rato de redes** · **SOS scroll:** cuando te entran ganas de abrir redes, un minuto guiado hasta que se pasan (cuenta los impulsos vencidos) · **tiempo en redes**: lo apuntas cada día, con tu límite y gráfica de la semana · biblioteca de historias leídas |
| **Diario** | **Escribir:** ¿qué tal fue tu día?, ánimo, 3 gratitudes y **una foto por día**; navegación a días anteriores; resumen automático de lo que hiciste ese día; **recuerdos** de hace una semana, un mes y un año · **Tu historia:** todos los días, del más reciente al más antiguo, con ánimo, texto, foto, hábitos y tareas hechas · **Fotos:** galería de todas tus fotos; al tocar una ves el día completo |
| **Metas** | **Propósitos** de la semana (máx. 3) y **metas de vida** por área con pasos y progreso · **Dinero:** no es una app de gastos (eso ya lo hace el banco): huchas de ahorro, **días sin gastar** y **“Antes de comprar, espera”** (apuntas un capricho, esperas 3-30 días y decides; lo que no compras cuenta como ahorro) · **Fechas:** fechas importantes con cuenta atrás (anuales o puntuales) |
| **Tú** | **Nivel y XP** · logros desbloqueables · **resumen de la semana pasada** · racha y mejor racha · estadísticas totales · **descubrimientos** calculados con tus datos · mapa de constancia · ranking de hábitos |

Además: **aviso emergente** al abrir la app cuando a una fecha importante le queda una semana o menos (una vez al día) · **modo oscuro** y **6 colores de acento** · **botón “+”** para apuntar en 2 toques (tarea, escribir mi día, foto, propósito, hábito, fecha, agua, Focus, respirar) · confeti al completar el día, todos los hábitos, una meta o una hucha · deshacer al borrar tareas · ajustes (nombre, tema y color, meta de agua, minutos de Focus) · **el logo cambia según el color elegido** · copia de seguridad y restauración · la pestaña se guarda en la URL.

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
    stats.ts        Rachas, puntuación del día, descubrimientos
    daylog.ts       Resumen de cada día para el historial y recuerdos
    stories.ts      Historias reales de superación (una por día)
    photos.ts       Fotos: compresión, IndexedDB y subida a Supabase Storage
    storage.ts      Guardado local (localStorage)
    cloud.ts        Conexión con Supabase
    sync.ts         Reglas de sincronización
    date.ts, money.ts, areas.ts, quotes.ts
    logic.test.ts   Tests
  state/            Hook principal + contexto (guardado automático, reloj, cambio de día)
  components/       Piezas reutilizables: Card, ItemRow, Ring, Heatmap, MoodPicker, Modal, Confetti…
  views/
    today/          Pestaña Hoy (+ Modo Focus, tareas)
    habits/         Pestaña Hábitos (+ ficha de hábito)
    goals/          Pestaña Metas (objetivos semanales y metas de vida)
    dopamine/       Pestaña Dopamina (historia del día, SOS scroll, tiempo en redes)
    diary/          Pestaña Diario (escribir, tu historia, fotos)
    goals/          (también) Dinero y Fechas dentro de Metas
    finance/        Dinero: huchas, días sin gastar, lista de espera
    you/            Pestaña Tú (progreso y logros)
```

## Cómo funciona

- **Guardado automático** en `localStorage` (clave `life-reset:v1`) en cada cambio.
- **Migración:** quien usara la primera versión conserva hábitos, tareas, objetivos e historial.
- **Cambio de día:** los hábitos se guardan por fecha, así que cada día empiezan sin marcar y el historial se conserva. Las tareas hechas se archivan en el historial de ese día y las pendientes pasan al siguiente. El agua empieza en 0. Los propósitos semanales se reinician el lunes (los cumplidos quedan guardados). El historial no se borra nunca. Se detecta aunque la app esté abierta a medianoche.
- **Racha:** días seguidos con al menos una acción: un hábito, una tarea, un propósito, un paso de una meta, escribir el diario, una foto, el ánimo, leer la historia del día, vencer un impulso de scroll, apuntar tu tiempo en redes, la meta de agua, una sesión de Focus, un día sin gastar o un aporte a una hucha. Si hoy aún no has hecho nada, la racha de ayer sigue viva.
- **Puntuación del día:** media de las partes que aplican hoy: hábitos, tareas (si hay) y diario (ánimo o texto).
- **Fotos:** se comprimen en el móvil (JPEG, máx. 1600 px), se guardan en el dispositivo (IndexedDB) y, con cuenta, se suben a Supabase Storage (bucket privado `photos`, carpeta del usuario). El diario solo guarda el identificador de la foto.
- **Dinero:** importes guardados en céntimos (sin errores de redondeo) y formato español (12,50 €).

## Cuentas y sincronización (Supabase)

La app es **local-first**: siempre lee y escribe al instante en el navegador (`localStorage`). Si la persona crea una cuenta (opcional), `CloudProvider` (`src/state/CloudContext.tsx`) sube los cambios a Supabase al poco rato y trae los de otros dispositivos al abrir la app, al volver a ella, al recuperar conexión y cada minuto.

- **Tabla:** `life_data` (una fila por usuario con todo su `AppData` en JSON). Esquema y reglas de seguridad en [`supabase/schema.sql`](supabase/schema.sql).
- **Seguridad:** Row Level Security; cada usuario solo puede leer y escribir su fila. La clave `anon/publishable` del `.env` es pública por diseño. **Nunca** pongas la `service_role/secret` en el proyecto.
- **Sin pisarse:** cada guardado lleva un número de versión (`rev`). Si otro dispositivo guardó antes, la app no sobrescribe: trae lo nuevo, o, si hay cambios en los dos lados, pregunta qué datos conservar y guarda los otros como copia en Ajustes.
- **Sin conexión:** los cambios quedan marcados como pendientes y se suben al volver internet.
- **Fotos:** bucket privado `photos`; cada usuario solo ve y sube a su carpeta `<id de usuario>/`.
- **Cerrar sesión** quita los datos y fotos del dispositivo (siguen en la cuenta). **Borrar cuenta** elimina cuenta, datos y fotos (RGPD).
- **Sin `.env`** la app funciona igual, solo en local.

### Configurar Supabase desde cero

1. Crea un proyecto en [supabase.com](https://supabase.com) (región UE).
2. **SQL Editor → New query:** pega `supabase/schema.sql` y ejecútalo (si ya tenías la tabla, ejecuta solo `supabase/photos.sql` para activar las fotos).
3. **Authentication → Sign In / Providers:** Email activado y **Confirm email desactivado** (el correo gratuito de Supabase solo envía a miembros del equipo; para activar la confirmación y la recuperación de contraseña, configura un SMTP propio, por ejemplo Resend, en Authentication → Emails).
4. **Authentication → URL Configuration:** Site URL = la URL publicada; añade `http://localhost:5173/**` en Redirect URLs.
5. Copia `.env.example` a `.env` con la Project URL y la clave publishable (Project Settings → API).

## Limitaciones de esta versión

1. **Sin cuenta, los datos viven solo en el navegador.** En iPhone, Safari puede borrarlos si no se visita la web en unos 7 días, salvo que se añada a la pantalla de inicio. Con cuenta, se guardan en la nube.
2. **Recuperar contraseña necesita un SMTP propio** (ver arriba); con el correo gratuito de Supabase los emails no llegan a los clientes.
3. **No hay control de acceso por pago:** quien tenga el enlace puede usarla y crear cuenta.
4. **No hay recordatorios ni notificaciones**, y el tiempo en redes lo apunta la persona (una web no puede leer el tiempo de uso del móvil).
5. **No funciona sin conexión la primera vez** (no hay service worker).
6. **Una sola moneda (€).**
7. **Una foto por día.** Sin cuenta, las fotos solo están en ese dispositivo y no entran en la copia de seguridad descargable.
8. **Interfaz en español** (con títulos de sección en inglés por estética).

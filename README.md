# LIFE RESET

> Organiza tu vida en 5 minutos al día.

Tu vida y tu progreso en una app, pensada para ayudarte a usar menos las redes sociales: hábitos diarios, tareas del día, historias reales de superación (y las de la comunidad), una **misión del día en la vida real**, **ligas con amigos donde se suman puntos viviendo** (hábitos, misión, menos redes y diario), un **diario con código que se lee como un libro**, metas y fechas importantes. Funciona desde un enlace, sin instalar nada, y se puede añadir a la pantalla de inicio.

**Tecnología:** React 19 · TypeScript · Vite · Tailwind CSS 4 · Lucide Icons. Supabase (opcional) para cuentas, sincronización y fotos.

---

## Qué incluye

| Pestaña | Contenido |
|---|---|
| **Hoy** | Saludo · **puntuación del día** (hábitos + tareas + diario) · racha de días entrando · **misión del día** (algo pequeño en la vida real, la misma para todos; al cumplirla, confeti) · **hábitos diarios y tareas de hoy en una sola tarjeta: deslizas a la izquierda para pasar de una a otra** · **“Tu liga hoy”** (fotos de perfil, puntos de hoy de cada uno, quién ha cumplido la misión y ha subido foto, y quién ha reaccionado a la tuya) · tu dosis de dopamina del día · **fechas de esta semana** (las más lejanas solo están en el calendario) |
| **Hábitos** | Hábitos **diarios** (siempre los mismos, todos los días); se editan o eliminan con el botón **⋯** de cada hábito · **historial completo**: un círculo por cada día del año, para todos juntos y para cada uno · racha por hábito · últimos 7 días (se puede corregir un olvido) · ficha con racha, mejor racha, % de 30 días y mapa de calor |
| **Dopamina** | **Feed vertical tipo TikTok.** Cada historia (47 reales, con fuente) se cuenta **por partes, como un story**: empieza con un gancho sin nombre (“¿Sabes quién es?”), toca para descubrirlo y seguir; toca a la izquierda para volver. Cada pocas historias, una tarjeta **“Para y piensa”**. **Comunidad:** los usuarios con cuenta publican su propia historia de superación (con nombre o anónima); se puede dar “me gusta” y denunciar. Las de la comunidad también aparecen mezcladas en “Para ti” |
| **Liga** | **Puntos del día (máx. 100):** hábitos hasta 40 (con menos de 3 hábitos no se llega al máximo), misión del día 30, redes sociales 20 (30 min o menos; 15 hasta 1 h; 5 hasta 2 h) y diario 10. Se mandan solos al servidor mientras usas la app y el día se cierra a medianoche. **Racha:** días seguidos con 50+ puntos; ×1,2 desde 3 días, ×1,5 desde 7, ×2 desde 30. Va de honor (es entre amigos). **Ligas de amigos** independientes (código o enlace, hasta 50; dentro de una liga no se repiten nombres) con **foto de perfil** y clasificación. **Fotos del día como historias:** cada uno sube una (nueva o del diario, también como prueba de la misión); se pasan a pantalla completa tocando a los lados, manteniendo para pausar y deslizando para cambiar de persona; **reacciones** que ve quien subió la foto. **Las de hoy se desbloquean al subir la tuya.** Para no engancharse: solo fotos de hoy y ayer, y al terminar sale “Ya estás al día”. La pestaña lleva un punto rojo si te falta la misión o la foto. La temporada termina el **31 de diciembre** con el **resumen del año** (puntos, misiones y puesto en cada liga) |
| **Diario** | **Código de 4 cifras opcional** (solo se guarda su huella; se cierra solo un minuto después de salir; si lo olvidas, se quita con la contraseña de tu cuenta) · racha de escritura, días escritos y fotos · **Hoy:** **hasta 6 fotos**, **titular del día**, ánimo, preguntas que te ayudan a escribir, 3 gratitudes y **recuerdos** · **solo se escribe el día de hoy: a medianoche la página se cierra** · **Mi libro:** el diario como un libro de verdad, **una página por día** con su foto (tipo polaroid), lo que escribiste a mano, el ánimo y sellos de hábitos y misión; se pasa la página deslizando o tocando los bordes. Índice por meses, buscador y una página al azar |
| **Metas** | **Mis metas:** te pregunta qué quieres conseguir y por qué; cada día escribes **qué has hecho para acercarte** y se va formando la historia de esa meta; al lograrla, “¡La he conseguido!” · **Calendario:** el mes con los eventos de cada día, tocas un día para verlos o anotar algo, y lo que viene (anuales o puntuales). Los avisos se ven al entrar en la app, no en el móvil |
| **Tú** (botón 🔥 arriba) | Simple: **racha de días seguidos entrando en la app**, mejor racha, días en total y el **cuadro de constancia** (20 semanas) |

Además: **aviso emergente cada vez que entras** si a una fecha importante le quedan 5 días o menos, con opción de **“No avisar más hasta el día”** por fecha · botón **“Añadir a la pantalla de inicio”** en Ajustes (instala con un toque en Chrome/Edge; en iPhone muestra los pasos) · **modo oscuro** y **6 colores de acento** · **botón “+”** para apuntar en 2 toques · confeti al completar el día, todos los hábitos o una meta · deshacer al borrar tareas · **el logo cambia según el color elegido** · la pestaña se guarda en la URL.

**Nada es inventado:** cada número sale de lo que el usuario ha hecho. Los descubrimientos solo aparecen cuando hay datos suficientes.

## Ejecutar en tu ordenador

Necesitas [Node.js](https://nodejs.org) 20 o superior.

```bash
npm install       # solo la primera vez
npm run dev       # abre http://localhost:5173
```

```bash
npm test          # tests de la lógica (días, rachas, diario, metas, migración…)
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
    stories.ts      Historias reales de superación, ganchos y tarjetas “Para y piensa” (feed)
    social.ts       Liga, puntos del día, fotos e historias de la comunidad (llamadas a Supabase)
    missions.ts     Misiones del día y cálculo de puntos (igual que en el servidor)
    lock.ts         Código del diario (SHA-256 con sal y muchas vueltas)
    wrapped.ts      Resumen del año
    photos.ts       Fotos: compresión, IndexedDB y subida a Supabase Storage
    storage.ts      Guardado local (localStorage)
    cloud.ts        Conexión con Supabase
    sync.ts         Reglas de sincronización
    install.ts      Botón “Añadir a la pantalla de inicio”
    date.ts, areas.ts, quotes.ts
    *.test.ts       Tests
  state/            Hook principal + contexto (guardado automático, reloj, cambio de día)
  components/       Piezas reutilizables: Card, ItemRow, Ring, Heatmap, MoodPicker, Modal, Confetti…
  views/
    today/          Pestaña Hoy (hábitos y tareas)
    habits/         Pestaña Hábitos (+ ficha de hábito)
    goals/          Pestaña Metas (mis metas y sus avances, calendario)
    dopamine/       Pestaña Dopamina (feed de historias y comunidad)
    league/         Pestaña Liga (puntos, fotos como historias, ligas, perfil, resumen del año)
    diary/          Pestaña Diario (hoy, el libro y el código)
    you/            Pestaña Tú
```

## Cómo funciona

- **Guardado automático** en `localStorage` (clave `life-reset:v1`) en cada cambio.
- **Migración:** quien usara la primera versión conserva hábitos, tareas, objetivos e historial.
- **Cambio de día:** los hábitos se guardan por fecha, así que cada día empiezan sin marcar y el historial se conserva. Las tareas hechas se archivan en el historial de ese día y las pendientes pasan al siguiente. Los propósitos semanales se reinician el lunes (los cumplidos quedan guardados). El historial no se borra nunca. Se detecta aunque la app esté abierta a medianoche.
- **Racha:** días seguidos entrando en la app (se guarda un registro por día en `visits`). Si hoy aún no has entrado, la racha de ayer sigue viva.
- **Diario:** solo se puede editar el día de hoy; los días pasados quedan cerrados (lo comprueba también la lógica, no solo la pantalla).
- **Puntuación del día:** media de las partes que aplican hoy: hábitos, tareas (si hay) y diario (ánimo o texto).
- **Fotos:** se comprimen en el móvil (JPEG, máx. 1600 px), se guardan en el dispositivo (IndexedDB) y, con cuenta, se suben a Supabase Storage (bucket privado `photos`, carpeta del usuario). El diario solo guarda el identificador de la foto.
- **Un solo archivo:** al compilar, el CSS, el JS y los logos van dentro de `index.html` (plugin en `vite.config.ts`). GitHub Pages a veces sirve archivos vacíos y la web se veía sin estilos; así carga entera o nada.

## Cuentas y sincronización (Supabase)

La app es **local-first**: siempre lee y escribe al instante en el navegador (`localStorage`). Si la persona crea una cuenta (opcional), `CloudProvider` (`src/state/CloudContext.tsx`) sube los cambios a Supabase al poco rato y trae los de otros dispositivos al abrir la app, al volver a ella, al recuperar conexión y cada minuto.

- **Tabla:** `life_data` (una fila por usuario con todo su `AppData` en JSON). Esquema y reglas de seguridad en [`supabase/schema.sql`](supabase/schema.sql).
- **Seguridad:** Row Level Security; cada usuario solo puede leer y escribir su fila. La clave `anon/publishable` del `.env` es pública por diseño. **Nunca** pongas la `service_role/secret` en el proyecto.
- **Sin pisarse:** cada guardado lleva un número de versión (`rev`). Si otro dispositivo guardó antes, la app no sobrescribe: trae lo nuevo, o, si hay cambios en los dos lados, pregunta qué datos conservar.
- **Sin conexión:** los cambios quedan marcados como pendientes y se suben al volver internet.
- **Fotos:** bucket privado `photos`; cada usuario solo ve y sube a su carpeta `<id de usuario>/`.
- **Cerrar sesión** quita los datos y fotos del dispositivo (siguen en la cuenta). **Borrar cuenta** elimina cuenta, datos y fotos (RGPD).
- **Sin `.env`** la app funciona igual, solo en local.

### Liga, reto diario e historias de la comunidad

Todo vive en [`supabase/social.sql`](supabase/social.sql): tablas con RLS y **sin acceso directo**; solo se usan funciones (`quiz_start`, `quiz_answer`, `league_standings`, `post_story`…). **Las respuestas correctas nunca llegan al navegador antes de contestar** y el tiempo lo mide el servidor, así que no se puede hacer trampa. El día cambia a medianoche de Madrid.

- **Preguntas:** [`supabase/questions.sql`](supabase/questions.sql) trae 211 (unos 70 días sin repetir; después vuelven a rotar). Cada día salen 2 de opciones y 1 de número, en un orden fijo igual para todos. Para añadir más: nuevas filas en `quiz_questions` (Table Editor o SQL). Para fijar una pregunta a un día concreto, rellena su columna `day`: tiene prioridad sobre la rotación.
- **Historias de la comunidad:** se publican al momento (máx. 3 al día por persona) y se ocultan solas con 3 denuncias. Para moderar a mano: Table Editor → `community_stories` → marca `hidden`.
- **Ligas:** cada persona puede crear 5 y estar en 10. Si el creador sale, la liga pasa al miembro más antiguo.
- **Fotos del día:** bucket privado `league-photos`. Solo las descargan quienes comparten liga contigo (y las de hoy, solo si ya han subido la suya). Se ven las de hoy y ayer. Quien creó la liga puede sacar a alguien; con eso deja de ver y de que le vean las fotos.
- **Fotos de perfil:** bucket privado `avatars` (1 MB, JPEG cuadrado). Solo las ven quienes comparten liga contigo.
- **Puntos del día:** tabla `day_scores`; la app manda cómo va tu día (`report_day`) y el servidor calcula los puntos y la racha. Solo se puede tocar el día de hoy. El antiguo reto de preguntas ya no sale en la app, pero los puntos que se hicieron con él siguen contando este año.

### Configurar Supabase desde cero

1. Crea un proyecto en [supabase.com](https://supabase.com) (región UE).
2. **SQL Editor → New query:** pega `supabase/schema.sql` y ejecútalo (si ya tenías la tabla, ejecuta solo `supabase/photos.sql` para activar las fotos). Después, igual con `supabase/social.sql` y luego `supabase/questions.sql` (liga, reto y comunidad). Se pueden volver a ejecutar sin perder datos.
3. **Authentication → Sign In / Providers:** Email activado y **Confirm email desactivado** (el correo gratuito de Supabase solo envía a miembros del equipo; para activar la confirmación y la recuperación de contraseña, configura un SMTP propio, por ejemplo Resend, en Authentication → Emails).
4. **Authentication → URL Configuration:** Site URL = la URL publicada; añade `http://localhost:5173/**` en Redirect URLs.
5. Copia `.env.example` a `.env` con la Project URL y la clave publishable (Project Settings → API).

## Limitaciones de esta versión

1. **Sin cuenta, los datos viven solo en el navegador.** En iPhone, Safari puede borrarlos si no se visita la web en unos 7 días, salvo que se añada a la pantalla de inicio. Con cuenta, se guardan en la nube.
2. **Recuperar contraseña necesita un SMTP propio** (ver arriba); con el correo gratuito de Supabase los emails no llegan a los clientes.
3. **No hay control de acceso por pago:** quien tenga el enlace puede usarla y crear cuenta.
4. **Las fechas se avisan dentro de la app** (al entrar), no con notificaciones en el móvil.
5. **No funciona sin conexión la primera vez** (no hay service worker).
6. **Hasta 6 fotos por día.** Sin cuenta, las fotos solo están en ese dispositivo.
7. **La liga, el reto y la comunidad necesitan cuenta**; el resto funciona sin ella.
8. **Las historias de la comunidad no se revisan antes de publicarse** (solo denuncias y moderación manual).

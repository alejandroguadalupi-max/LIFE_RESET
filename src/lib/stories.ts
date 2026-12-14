import type { DateKey } from './types'

/**
 * Historias reales de superación, una por día.
 * Todas son hechos documentados (entrevistas, biografías o libros de sus protagonistas).
 * Se ven como un feed vertical (tipo TikTok, pero de lo que te hace crecer), mezcladas con
 * «verdades»: datos y frases reales que te recuerdan que tu tiempo vale oro.
 */
export interface Story {
  id: string
  emoji: string
  name: string
  role: string
  title: string
  story: string[]
  lesson: string
  challenge?: string
  source: string
}

export const STORIES: Story[] = [
  {
    id: 'rowling',
    emoji: '📚',
    name: 'J. K. Rowling',
    role: 'Escritora',
    title: '12 editoriales le dijeron que no',
    story: [
      'A principios de los 90, Joanne Rowling era madre soltera en Edimburgo y vivía de ayudas del Estado. Ella misma contó en Harvard que en esa época era «todo lo pobre que se puede ser en Gran Bretaña sin estar en la calle».',
      'Escribía en cafeterías mientras su hija dormía. Cuando terminó el primer libro de Harry Potter, lo rechazaron 12 editoriales.',
      'La pequeña Bloomsbury lo aceptó en 1996, en parte porque a la hija de 8 años del editor le encantó el primer capítulo. Hoy la saga ha vendido más de 500 millones de libros.',
    ],
    lesson: 'Un «no» no es el final. A veces solo falta encontrar el «sí» correcto.',
    challenge: 'Cuando te vengan las ganas de abrir redes, escribe 10 minutos sobre algo que te gustaría crear.',
    source: 'Discurso de J. K. Rowling en Harvard (2008)',
  },
  {
    id: 'jordan',
    emoji: '🏀',
    name: 'Michael Jordan',
    role: 'Jugador de baloncesto',
    title: 'Se quedó fuera del equipo del instituto',
    story: [
      'En 1978, con 15 años, Michael Jordan se presentó a las pruebas del primer equipo de su instituto en Wilmington (Carolina del Norte). No lo eligieron y lo mandaron al equipo júnior.',
      'Se fue a casa y lloró. Después empezó a entrenar antes de clase y a usar ese recuerdo como gasolina.',
      'Terminó ganando 6 anillos de la NBA. En un anuncio famoso dijo: «He fallado más de 9.000 tiros en mi carrera… He fallado una y otra vez. Por eso tengo éxito».',
    ],
    lesson: 'Los fallos no te definen; lo que haces después de fallar, sí.',
    challenge: 'Hoy, en lugar de 20 minutos de vídeos, haz 20 minutos de algo que quieras mejorar.',
    source: 'Biografías de Michael Jordan y anuncio de Nike (1997)',
  },
  {
    id: 'king',
    emoji: '✍️',
    name: 'Stephen King',
    role: 'Escritor',
    title: 'Tiró «Carrie» a la basura',
    story: [
      'Stephen King coleccionaba cartas de rechazo clavadas en un clavo de la pared. Con el tiempo pesaban tanto que tuvo que cambiar el clavo por uno más grande.',
      'Trabajaba en una lavandería y como profesor, y escribía por las noches en un cuarto diminuto. Un día tiró a la papelera las primeras páginas de Carrie porque no le convencían.',
      'Su mujer, Tabitha, las sacó de la basura, las leyó y le dijo que siguiera. Carrie se publicó en 1974 y fue el principio de todo.',
    ],
    lesson: 'Rodéate de gente que crea en ti, y no tires tu trabajo antes de tiempo.',
    challenge: 'Escríbele hoy a alguien que te apoya para darle las gracias. Un mensaje real, no un «me gusta».',
    source: 'Stephen King, «Mientras escribo» (2000)',
  },
  {
    id: 'sanders',
    emoji: '🍗',
    name: 'Harland Sanders',
    role: 'Fundador de KFC',
    title: 'Empezó de nuevo con 65 años',
    story: [
      'Harland Sanders tuvo decenas de trabajos: granjero, bombero de tren, vendedor de seguros… Con su restaurante de carretera en Corbin (Kentucky) por fin le iba bien.',
      'Pero en los años 50 construyeron una autopista que desvió el tráfico y el negocio se hundió. Tuvo que venderlo en subasta y, con 65 años, vivía de una pensión de unos 105 dólares al mes.',
      'Se subió al coche con su receta y fue de restaurante en restaurante ofreciendo franquicias. En 1964 vendió KFC por 2 millones de dólares.',
    ],
    lesson: 'Nunca es tarde para empezar algo nuevo.',
    challenge: 'Dedica a tu proyecto o a tu meta el tiempo que hoy ibas a pasar en redes.',
    source: 'Biografía oficial de KFC y de Harland Sanders',
  },
  {
    id: 'hamilton',
    emoji: '🏄‍♀️',
    name: 'Bethany Hamilton',
    role: 'Surfista',
    title: 'Volvió al agua un mes después del tiburón',
    story: [
      'El 31 de octubre de 2003, con 13 años, Bethany Hamilton surfeaba en Kauai (Hawái) cuando un tiburón tigre le arrancó el brazo izquierdo. Perdió casi el 60 % de su sangre.',
      'Apenas un mes después volvió a subirse a una tabla. Tuvo que reaprender a remar y a levantarse con un solo brazo.',
      'En 2005 ganó un campeonato nacional de surf en Estados Unidos y siguió compitiendo como profesional.',
    ],
    lesson: 'Adaptarse no es rendirse: es encontrar otra forma de llegar.',
    challenge: 'Sal hoy a moverte 20 minutos sin el móvil en la mano.',
    source: 'Bethany Hamilton, «Soul Surfer» (2004)',
  },
  {
    id: 'nadal',
    emoji: '🎾',
    name: 'Rafa Nadal',
    role: 'Tenista',
    title: 'Le dijeron que quizá no podría seguir jugando',
    story: [
      'En 2005, con solo 19 años y recién ganado su primer Roland Garros, a Rafa Nadal le diagnosticaron el síndrome de Müller-Weiss, una lesión crónica en un hueso del pie izquierdo.',
      'Los médicos le advirtieron de que quizá no podría competir al máximo nivel. Pasó meses sin poder jugar y con dolor.',
      'Con plantillas especiales, mucho trabajo y paciencia, siguió casi dos décadas más: ganó 22 Grand Slams, 14 de ellos en Roland Garros.',
    ],
    lesson: 'La constancia y la cabeza pueden más que un mal diagnóstico.',
    challenge: 'Elige una cosa difícil de hoy y hazla antes de mirar el móvil.',
    source: 'Entrevistas a Rafa Nadal y su equipo médico',
  },
  {
    id: 'perales',
    emoji: '🏊‍♀️',
    name: 'Teresa Perales',
    role: 'Nadadora paralímpica',
    title: 'De perder la movilidad a 28 medallas',
    story: [
      'Con 19 años, la zaragozana Teresa Perales perdió la movilidad de las piernas por una neuropatía. Tuvo que reconstruir su vida desde la silla de ruedas.',
      'Poco después empezó a nadar. Al principio apenas sabía; entrenó hasta convertirse en una de las mejores del mundo.',
      'En París 2024 consiguió su medalla paralímpica número 28, las mismas que Michael Phelps en los Juegos Olímpicos.',
    ],
    lesson: 'Tu punto de partida no decide tu punto de llegada.',
    challenge: 'Haz hoy algo que nunca hayas hecho, aunque sea pequeño. Sin grabarlo.',
    source: 'Comité Paralímpico Español',
  },
  {
    id: 'ortega',
    emoji: '🧵',
    name: 'Amancio Ortega',
    role: 'Fundador de Inditex',
    title: 'Dejó el colegio a los 14 para trabajar',
    story: [
      'Amancio Ortega nació en 1936 en un pueblo de León. Su familia se mudó a A Coruña y, con 14 años, dejó los estudios para trabajar de recadero en una camisería.',
      'Allí aprendió el oficio desde abajo: cómo se cortaba la tela, qué querían los clientes y cuánto costaba todo.',
      'Años después empezó a fabricar batas con su familia, y en 1975 abrió la primera tienda Zara en A Coruña. Hoy Inditex está en todo el mundo.',
    ],
    lesson: 'Aprender bien un oficio, paso a paso, es una base enorme.',
    challenge: 'Dedica 30 minutos a aprender algo útil (un curso, un libro) en vez de hacer scroll.',
    source: 'Historia corporativa de Inditex',
  },
  {
    id: 'schultz',
    emoji: '☕',
    name: 'Howard Schultz',
    role: 'Impulsor de Starbucks',
    title: '217 inversores le dijeron que no',
    story: [
      'Howard Schultz creció en un barrio de viviendas sociales de Brooklyn. Fue el primero de su familia en ir a la universidad.',
      'Quería crear cafeterías al estilo italiano. Cuenta en su libro que habló con 242 inversores y 217 le dijeron que no.',
      'Con lo que consiguió montó su propia cafetería, Il Giornale, y en 1987 compró Starbucks, que entonces solo tenía unas pocas tiendas.',
    ],
    lesson: 'Necesitas muchos «no» para llegar a los «sí» que importan.',
    challenge: 'Haz hoy esa llamada o envía ese mensaje que llevas días aplazando.',
    source: 'Howard Schultz, «Pour Your Heart Into It» (1997)',
  },
  {
    id: 'acton',
    emoji: '💬',
    name: 'Brian Acton y Jan Koum',
    role: 'Fundadores de WhatsApp',
    title: 'Twitter y Facebook no lo quisieron contratar',
    story: [
      'En 2009, Brian Acton se presentó a trabajos en Twitter y en Facebook. Le rechazaron en los dos. Tuiteó: «Facebook me ha dicho que no. Con ganas de la próxima aventura».',
      'Ese mismo año creó WhatsApp con Jan Koum, que había llegado a Estados Unidos desde Ucrania con 16 años y cuya familia vivió un tiempo de cupones de comida.',
      'En 2014, Facebook, la empresa que lo había rechazado, compró WhatsApp por unos 19.000 millones de dólares.',
    ],
    lesson: 'Un rechazo puede ser la puerta a algo mucho mejor.',
    challenge: 'Escribe tres cosas que harías si nadie te dijera que no. Elige una y da el primer paso.',
    source: 'Tuits de Brian Acton (2009) y prensa de 2014',
  },
  {
    id: 'blakely',
    emoji: '💼',
    name: 'Sara Blakely',
    role: 'Fundadora de Spanx',
    title: 'Vendía faxes puerta a puerta',
    story: [
      'Sara Blakely suspendió el examen de acceso a la carrera de Derecho y pasó siete años vendiendo máquinas de fax puerta a puerta.',
      'Con 5.000 dólares ahorrados y sin saber nada de moda ni de empresas, creó Spanx en el año 2000. Escribió ella misma la patente.',
      'En 2012, Forbes la nombró la mujer más joven en hacerse multimillonaria por sí misma.',
    ],
    lesson: 'No necesitas saberlo todo para empezar. Se aprende por el camino.',
    challenge: 'Apunta una idea que tengas y el primer paso para hacerla. Hazlo hoy.',
    source: 'Forbes (2012)',
  },
  {
    id: 'dyson',
    emoji: '🌀',
    name: 'James Dyson',
    role: 'Inventor',
    title: '5.127 prototipos',
    story: [
      'James Dyson se hartó de que su aspiradora perdiera fuerza al llenarse la bolsa. Pensó que podría hacer una sin bolsa.',
      'Pasó cinco años construyendo prototipos en un cobertizo, viviendo de lo que ganaba su mujer como profesora de arte. Hizo 5.127 versiones antes de que una funcionara.',
      'Las grandes marcas no quisieron su invento, así que lo fabricó él. Hoy su empresa es conocida en todo el mundo.',
    ],
    lesson: 'Cada intento fallido te acerca al que funciona.',
    challenge: 'Repite hoy algo que te salió mal, sin mirar el móvil mientras lo haces.',
    source: 'James Dyson, «Against the Odds» (1997)',
  },
  {
    id: 'airbnb',
    emoji: '🥣',
    name: 'Brian Chesky y Joe Gebbia',
    role: 'Fundadores de Airbnb',
    title: 'Vendieron cereales para no cerrar',
    story: [
      'En 2008, Airbnb casi no tenía usuarios y sus fundadores acumulaban deudas en tarjetas de crédito.',
      'Para sobrevivir diseñaron cajas de cereales de edición limitada sobre las elecciones de Estados Unidos («Obama O’s» y «Cap’n McCain’s»). Las vendieron y sacaron unos 30.000 dólares.',
      'Ese ingenio llamó la atención de la aceleradora Y Combinator, que invirtió en ellos. El resto es historia.',
    ],
    lesson: 'Cuando parece que no hay salida, la creatividad abre una.',
    challenge: 'Resuelve hoy un problema pequeño que tengas en lugar de distraerte de él.',
    source: 'Y Combinator y entrevistas a los fundadores',
  },
  {
    id: 'jobs',
    emoji: '🍎',
    name: 'Steve Jobs',
    role: 'Cofundador de Apple',
    title: 'Le echaron de su propia empresa',
    story: [
      'En 1985, con 30 años, Steve Jobs fue apartado de Apple, la empresa que había fundado en un garaje.',
      'En vez de hundirse, fundó NeXT y compró un pequeño estudio de animación al que llamó Pixar, que acabaría haciendo Toy Story.',
      'En 1997 Apple compró NeXT y Jobs volvió. Años después dijo en Stanford: «Que me echaran de Apple fue lo mejor que me pudo pasar».',
    ],
    lesson: 'Un golpe duro puede ser el comienzo de tu etapa más creativa.',
    challenge: 'Piensa en algo que salió mal este año y escribe qué aprendiste. Sin pantallas alrededor.',
    source: 'Discurso de Steve Jobs en Stanford (2005)',
  },
  {
    id: 'messi',
    emoji: '⚽',
    name: 'Leo Messi',
    role: 'Futbolista',
    title: 'Demasiado pequeño para el fútbol',
    story: [
      'Con unos 10 años, a Leo Messi le diagnosticaron un déficit de la hormona del crecimiento. Necesitaba un tratamiento caro que su familia no podía pagar.',
      'El FC Barcelona aceptó pagárselo. En diciembre de 2000 le firmaron el primer compromiso en una servilleta de papel, y con 13 años se mudó a Barcelona lejos de sus amigos.',
      'Se pinchaba él mismo cada noche. Acabó ganando ocho Balones de Oro y un Mundial.',
    ],
    lesson: 'Lo que parece una desventaja puede convertirse en tu historia.',
    challenge: 'Entrena hoy algo que se te dé mal durante 15 minutos.',
    source: 'Biografías de Leo Messi y FC Barcelona',
  },
  {
    id: 'newport',
    emoji: '📵',
    name: 'Cal Newport',
    role: 'Profesor y escritor',
    title: 'Nunca ha tenido redes sociales',
    story: [
      'Cal Newport es profesor de informática en la Universidad de Georgetown. Nunca ha tenido una cuenta en redes sociales.',
      'Defiende el «trabajo profundo»: concentrarse sin distracciones en lo que importa. Con ese método ha escrito varios libros y cientos de artículos.',
      'En «Minimalismo digital» propone un reto: 30 días sin las apps opcionales, y después volver a añadir solo las que de verdad mejoran tu vida.',
    ],
    lesson: 'Tu atención es tu recurso más valioso. Protégela.',
    challenge: 'Borra hoy del móvil una red social durante 24 horas. Mañana decides si vuelve.',
    source: 'Cal Newport, «Deep Work» (2016) y «Minimalismo digital» (2019)',
  },
  {
    id: 'sheeran',
    emoji: '🎸',
    name: 'Ed Sheeran',
    role: 'Músico',
    title: 'Dejó el móvil y no lo echa de menos',
    story: [
      'Antes de ser famoso, Ed Sheeran dio cientos de conciertos en bares pequeños. Contó que algunas noches dormía en el metro de Londres porque no tenía dónde quedarse.',
      'Cuando llegó el éxito, el móvil empezó a comerse su tiempo: no paraba de contestar mensajes.',
      'En 2015 decidió dejar de usar móvil. Ha contado que desde entonces está menos agobiado, más presente y que solo usa el email.',
    ],
    lesson: 'Estar menos disponible para el móvil es estar más disponible para tu vida.',
    challenge: 'Deja hoy el móvil en otra habitación durante una hora entera.',
    source: 'Entrevistas a Ed Sheeran',
  },
  {
    id: 'kipchoge',
    emoji: '🏃',
    name: 'Eliud Kipchoge',
    role: 'Maratoniano',
    title: 'Falló por 25 segundos y lo volvió a intentar',
    story: [
      'En 2017, Eliud Kipchoge intentó correr un maratón en menos de dos horas, algo que muchos creían imposible. Se quedó a solo 25 segundos.',
      'No se rindió: siguió entrenando con la misma rutina disciplinada de siempre, apuntando cada entrenamiento en un cuaderno.',
      'En 2019, en Viena, corrió los 42 km en 1 h 59 min 40 s. Su frase: «Ningún humano tiene límites».',
    ],
    lesson: 'La disciplina diaria convierte lo imposible en cuestión de tiempo.',
    challenge: 'Apunta en papel lo que has hecho hoy. Sin compartirlo con nadie.',
    source: 'INEOS 1:59 Challenge (2019)',
  },
  {
    id: 'oprah',
    emoji: '🎙️',
    name: 'Oprah Winfrey',
    role: 'Presentadora',
    title: 'La quitaron de las noticias',
    story: [
      'Oprah Winfrey nació en la pobreza en una zona rural de Misisipi y tuvo una infancia muy dura.',
      'Con 22 años consiguió presentar las noticias de la tarde en una cadena de Baltimore, pero a los pocos meses la apartaron porque no encajaba.',
      'La pasaron a un programa matinal de entrevistas. Allí descubrió su verdadero talento, y acabó creando uno de los programas más vistos de la historia.',
    ],
    lesson: 'A veces lo que parece un paso atrás te pone en tu sitio.',
    challenge: 'Ten hoy una conversación de verdad, cara a cara, sin móviles en la mesa.',
    source: 'Biografías de Oprah Winfrey',
  },
  {
    id: 'disney',
    emoji: '🐭',
    name: 'Walt Disney',
    role: 'Creador de animación',
    title: 'Quebró y perdió a su personaje',
    story: [
      'En 1923, el primer estudio de Walt Disney en Kansas City, Laugh-O-Gram, quebró. Se fue a Hollywood casi sin dinero.',
      'Allí creó un personaje de éxito, Oswald el conejo afortunado. Pero en 1928 descubrió que los derechos no eran suyos y se lo quitaron, junto a casi todo su equipo.',
      'En el tren de vuelta empezó a dibujar un ratón. Ese mismo año estrenó Steamboat Willie con Mickey Mouse.',
    ],
    lesson: 'Cuando te quitan algo, todavía te queda tu capacidad de crear.',
    challenge: 'Crea algo con tus manos hoy (dibujar, cocinar, escribir) en vez de consumir contenido.',
    source: 'Walt Disney Family Museum',
  },
  {
    id: 'malala',
    emoji: '📖',
    name: 'Malala Yousafzai',
    role: 'Activista',
    title: 'Le dispararon por querer estudiar',
    story: [
      'Malala creció en el valle de Swat (Pakistán), donde los talibanes prohibieron a las niñas ir al colegio. Ella siguió defendiendo su derecho a estudiar.',
      'En octubre de 2012, con 15 años, un talibán le disparó en la cabeza en el autobús escolar. Sobrevivió tras varias operaciones.',
      'Siguió con su lucha y en 2014, con 17 años, se convirtió en la persona más joven en recibir el Premio Nobel de la Paz.',
    ],
    lesson: 'Aprender es un privilegio que vale la pena aprovechar.',
    challenge: 'Lee hoy 10 páginas de un libro antes de abrir cualquier red social.',
    source: 'Malala Yousafzai, «Yo soy Malala» (2013)',
  },
  {
    id: 'frankl',
    emoji: '🕯️',
    name: 'Viktor Frankl',
    role: 'Psiquiatra',
    title: 'Encontró sentido en el peor lugar',
    story: [
      'Viktor Frankl, psiquiatra vienés, sobrevivió a varios campos de concentración nazis, entre ellos Auschwitz. Perdió allí a gran parte de su familia.',
      'Observó que quienes tenían un «para qué» resistían mejor: alguien a quien volver, una obra que terminar.',
      'Tras la guerra escribió «El hombre en busca de sentido» en apenas nueve días. Lo han leído millones de personas.',
    ],
    lesson: '«Al hombre se le puede arrebatar todo salvo una cosa: elegir su actitud».',
    challenge: 'Escribe en tu diario para qué haces lo que haces. Sin pantallas durante 10 minutos.',
    source: 'Viktor Frankl, «El hombre en busca de sentido» (1946)',
  },
  {
    id: 'hawking',
    emoji: '🌌',
    name: 'Stephen Hawking',
    role: 'Físico',
    title: 'Le dieron dos años de vida',
    story: [
      'En 1963, con 21 años, a Stephen Hawking le diagnosticaron ELA, una enfermedad que paraliza poco a poco el cuerpo. Los médicos le dieron unos dos años de vida.',
      'Vivió 55 años más. Perdió la movilidad y la voz, pero siguió investigando con una silla adaptada y un sintetizador de voz.',
      'Hizo descubrimientos clave sobre los agujeros negros y escribió «Breve historia del tiempo», un éxito mundial.',
    ],
    lesson: 'Concéntrate en lo que sí puedes hacer.',
    challenge: 'Mira el cielo cinco minutos esta noche. Sin hacerle foto.',
    source: 'Universidad de Cambridge',
  },
  {
    id: 'biles',
    emoji: '🤸‍♀️',
    name: 'Simone Biles',
    role: 'Gimnasta',
    title: 'Paró para cuidar su mente',
    story: [
      'En los Juegos de Tokio 2020, Simone Biles, la gimnasta más laureada de la historia, se retiró de varias finales. Sufría bloqueos que le hacían perder la orientación en el aire.',
      'Recibió críticas enormes en redes sociales. Aun así, priorizó su salud mental y se tomó un descanso.',
      'Volvió en París 2024 y ganó tres oros y una plata.',
    ],
    lesson: 'Parar a tiempo también es de valientes.',
    challenge: 'Silencia hoy las notificaciones de todas tus redes. Tu cabeza te lo agradecerá.',
    source: 'Comité Olímpico Internacional',
  },
  {
    id: 'huffington',
    emoji: '😴',
    name: 'Arianna Huffington',
    role: 'Fundadora del HuffPost',
    title: 'Se desmayó de agotamiento',
    story: [
      'En 2007, Arianna Huffington se desmayó de agotamiento en su despacho, se golpeó con la mesa y se rompió el pómulo. Dormía muy poco y vivía pegada al móvil.',
      'Ese golpe le hizo cambiar: empezó a dormir más y a dejar el móvil cargando fuera del dormitorio.',
      'Escribió sobre ello en «Thrive» y fundó una empresa dedicada a ayudar a la gente a vivir con menos estrés.',
    ],
    lesson: 'Descansar no es perder el tiempo: es lo que te permite rendir.',
    challenge: 'Esta noche, deja el móvil cargando fuera de tu habitación.',
    source: 'Arianna Huffington, «Thrive» (2014)',
  },
  {
    id: 'ronaldo',
    emoji: '❤️‍🔥',
    name: 'Cristiano Ronaldo',
    role: 'Futbolista',
    title: 'Operado del corazón a los 15',
    story: [
      'Cristiano Ronaldo creció en Madeira en una familia humilde. Con 12 años se fue solo a Lisboa a la academia del Sporting, y lloraba por las noches echando de menos a su familia.',
      'Con 15 años le detectaron taquicardia, un problema de corazón que podía acabar con su carrera. Le operaron y a los pocos días ya estaba entrenando.',
      'Su obsesión por el trabajo diario le llevó a ganar cinco Balones de Oro.',
    ],
    lesson: 'El talento ayuda, pero el trabajo diario es lo que marca la diferencia.',
    challenge: 'Haz hoy tu hábito más difícil primero, antes de mirar el móvil.',
    source: 'Entrevistas a Cristiano Ronaldo y su madre',
  },
  {
    id: 'curie',
    emoji: '🧪',
    name: 'Marie Curie',
    role: 'Científica',
    title: 'Estudió en una universidad clandestina',
    story: [
      'En la Polonia ocupada en la que creció Marie Curie, las mujeres no podían ir a la universidad. Estudió en la «Universidad Flotante», que se reunía en secreto.',
      'Trabajó años de institutriz para pagar los estudios de su hermana en París, con el trato de que luego su hermana la ayudaría a ella.',
      'Llegó a París, se licenció y se convirtió en la primera persona en ganar dos premios Nobel en dos ciencias diferentes.',
    ],
    lesson: 'Cuando la puerta está cerrada, busca otra entrada.',
    challenge: 'Dedica 25 minutos con el móvil en otra habitación a estudiar o aprender algo hoy.',
    source: 'Fundación Nobel',
  },
  {
    id: 'gardner',
    emoji: '👞',
    name: 'Chris Gardner',
    role: 'Empresario',
    title: 'Sin casa, con su hijo pequeño',
    story: [
      'A principios de los 80, Chris Gardner estaba haciendo unas prácticas como corredor de bolsa en San Francisco. Al mismo tiempo, se quedó sin casa con su hijo de un año.',
      'Dormían en albergues, en la oficina e incluso en el baño de una estación de metro. Por el día él trabajaba más horas que nadie.',
      'Consiguió el puesto y en 1987 fundó su propia empresa. Su historia inspiró la película «En busca de la felicidad».',
    ],
    lesson: 'Tu situación de hoy no es tu destino.',
    challenge: 'Haz hoy una cosa que acerque tu meta grande, aunque sea de 10 minutos.',
    source: 'Chris Gardner, «The Pursuit of Happyness» (2006)',
  },
  {
    id: 'estudio-redes',
    emoji: '🔬',
    name: 'Universidad de Pensilvania',
    role: 'Estudio científico',
    title: '30 minutos de redes al día',
    story: [
      'En 2018, investigadoras de la Universidad de Pensilvania pidieron a un grupo de estudiantes que limitaran Facebook, Instagram y Snapchat a 10 minutos cada una al día durante tres semanas.',
      'Otro grupo siguió usando las redes como siempre.',
      'Quienes las limitaron se sintieron claramente menos solos y menos deprimidos que el otro grupo.',
    ],
    lesson: 'Menos redes no es menos vida: suele ser más.',
    challenge: 'Ponte hoy un límite de 30 minutos en total para tus redes, con el temporizador del móvil.',
    source: 'Hunt et al., Journal of Social and Clinical Psychology (2018)',
  },
  {
    id: 'marin',
    emoji: '🏸',
    name: 'Carolina Marín',
    role: 'Jugadora de bádminton',
    title: 'De Huelva a la cima del mundo',
    story: [
      'Carolina Marín empezó a jugar al bádminton con 8 años en Huelva, en un país donde casi nadie lo practicaba. Con 14 se fue a Madrid a entrenar lejos de su familia.',
      'Llegó a ser campeona del mundo y campeona olímpica en Río 2016, la primera no asiática en conseguirlo.',
      'En 2019 se rompió el ligamento de la rodilla en plena final. Se recuperó, volvió a ganar títulos y siguió levantándose después de cada lesión.',
    ],
    lesson: '«Puedo porque pienso que puedo».',
    challenge: 'Escríbete una frase de ánimo y léela cada vez que vayas a abrir redes hoy.',
    source: 'Federación Española de Bádminton',
  },
  {
    id: 'edison',
    emoji: '💡',
    name: 'Thomas Edison',
    role: 'Inventor',
    title: 'Vio arder el trabajo de su vida a los 67 años',
    story: [
      'En diciembre de 1914, un incendio destruyó buena parte de la fábrica de Thomas Edison en West Orange (Nueva Jersey). Se perdieron años de prototipos y documentos.',
      'Según contó su hijo Charles, Edison, con 67 años, le pidió que fuera a buscar a su madre porque «nunca volverá a ver un fuego así». Al día siguiente dijo que había algo bueno en el desastre: todos los errores se habían quemado.',
      'Empezaron a reconstruir enseguida y, en pocas semanas, la fábrica volvía a producir.',
    ],
    lesson: 'Nunca es tarde para empezar de nuevo. A veces el desastre te deja el camino despejado.',
    source: 'Relato de Charles Edison; Thomas Edison National Historical Park',
  },
  {
    id: 'lincoln',
    emoji: '🎩',
    name: 'Abraham Lincoln',
    role: 'Presidente de EE. UU.',
    title: 'Perdió elección tras elección',
    story: [
      'Abraham Lincoln creció en una cabaña de troncos y apenas fue a la escuela: aprendió leyendo los pocos libros que conseguía prestados.',
      'Perdió su primera elección en 1832. Años después perdió dos veces la carrera al Senado (1855 y 1858) y la nominación a vicepresidente en 1856.',
      'En 1860 fue elegido presidente de Estados Unidos. Llevó al país a través de la Guerra Civil y abolió la esclavitud.',
    ],
    lesson: 'Perder una batalla no es perder la guerra. Sigue presentándote.',
    source: 'Biblioteca y Museo Presidencial Abraham Lincoln',
  },
  {
    id: 'carrey',
    emoji: '🎭',
    name: 'Jim Carrey',
    role: 'Actor',
    title: 'Se escribió un cheque de 10 millones',
    story: [
      'Cuando Jim Carrey era adolescente, su familia pasó una época tan dura que llegaron a vivir en una furgoneta. Él dejó el instituto para trabajar como conserje y ayudar en casa.',
      'Años después, sin éxito todavía en Hollywood, se escribió a sí mismo un cheque de 10 millones de dólares «por servicios de actuación», con fecha de Acción de Gracias de 1995. Lo llevaba en la cartera.',
      'Poco antes de esa fecha supo que cobraría 10 millones por «Dos tontos muy tontos». Él mismo lo contó en el programa de Oprah Winfrey.',
    ],
    lesson: 'Visualiza a dónde vas… y luego trabaja como si ya estuvieras de camino.',
    source: 'Entrevista con Oprah Winfrey (1997)',
  },
  {
    id: 'stallone',
    emoji: '🥊',
    name: 'Sylvester Stallone',
    role: 'Actor y guionista',
    title: 'No vendió su guion sin protagonizarlo',
    story: [
      'A mediados de los 70, Sylvester Stallone estaba casi sin dinero y nadie le daba papeles. Él mismo ha contado que llegó a vender a su perro porque no podía alimentarlo.',
      'Escribió el guion de Rocky en pocos días. Los estudios querían comprarlo, pero con una estrella famosa. Él se negó: o lo protagonizaba él, o no había trato.',
      'Al final aceptaron con poco presupuesto. Rocky ganó el Óscar a la mejor película y Stallone recuperó a su perro, que sale en la película.',
    ],
    lesson: 'Apuesta por ti aunque nadie más lo haga todavía.',
    source: 'Entrevistas de Sylvester Stallone; Academia de Hollywood (1977)',
  },
  {
    id: 'johnson',
    emoji: '💪',
    name: 'Dwayne Johnson',
    role: 'Actor',
    title: 'Con 7 dólares en el bolsillo',
    story: [
      'Dwayne Johnson soñaba con ser jugador profesional de fútbol americano. Las lesiones le cerraron la puerta de la NFL y en 1995 lo echaron de un equipo de la liga canadiense.',
      'Volvió a casa de sus padres con 7 dólares en el bolsillo. Él lo recuerda como uno de los peores momentos de su vida.',
      'Empezó de cero en la lucha libre y después en el cine. Llamó a su productora «Seven Bucks» (siete dólares) para no olvidar de dónde venía.',
    ],
    lesson: 'Tu peor momento puede ser el punto de partida de tu mejor historia.',
    source: 'Entrevistas de Dwayne Johnson; Seven Bucks Productions',
  },
  {
    id: 'vujicic',
    emoji: '🌊',
    name: 'Nick Vujicic',
    role: 'Conferenciante',
    title: 'Nació sin brazos ni piernas',
    story: [
      'Nick Vujicic nació en Australia en 1982 con una enfermedad rarísima: sin brazos ni piernas. De niño sufrió acoso y llegó a sentir que su vida no tenía sentido.',
      'Poco a poco aprendió a escribir, a usar el ordenador, a nadar e incluso a hacer surf con el pequeño pie que tiene.',
      'Hoy da conferencias por todo el mundo y ha hablado ante millones de personas sobre esperanza y propósito.',
    ],
    lesson: 'No eliges lo que te toca. Sí eliges qué haces con ello.',
    source: 'Life Without Limbs; libro «Una vida sin límites» (2010)',
  },
  {
    id: 'rudolph',
    emoji: '🏃‍♀️',
    name: 'Wilma Rudolph',
    role: 'Atleta olímpica',
    title: 'Le dijeron que no volvería a andar',
    story: [
      'Wilma Rudolph fue la vigésima de 22 hermanos. De pequeña tuvo polio y los médicos dijeron que quizá nunca podría caminar con normalidad. Llevó un aparato ortopédico en la pierna durante años.',
      'Su familia le daba masajes en la pierna cada día. Con unos 12 años ya caminaba sin ayuda y empezó a correr.',
      'En los Juegos de Roma 1960 ganó tres medallas de oro y la llamaron la mujer más rápida del mundo.',
    ],
    lesson: 'Lo que hoy te frena puede ser lo que mañana te haga imparable.',
    source: 'Comité Olímpico Internacional',
  },
  {
    id: 'wang',
    emoji: '👗',
    name: 'Vera Wang',
    role: 'Diseñadora de moda',
    title: 'Su primer vestido, a los 40',
    story: [
      'Vera Wang fue patinadora de competición, pero no consiguió plaza en el equipo olímpico de Estados Unidos.',
      'Trabajó 17 años como editora en Vogue y pasó después por Ralph Lauren. No le ascendieron al puesto que quería.',
      'Con 40 años diseñó su primer vestido de novia y abrió su propia tienda. Hoy es una de las diseñadoras más famosas del mundo.',
    ],
    lesson: 'No hay edad límite para empezar lo que de verdad te importa.',
    source: 'Biografía de Vera Wang; entrevistas en Vogue',
  },
  {
    id: 'child',
    emoji: '🍳',
    name: 'Julia Child',
    role: 'Cocinera y escritora',
    title: 'Aprendió a cocinar a los 37',
    story: [
      'Julia Child no sabía cocinar casi nada cuando se mudó a París con su marido. Con 37 años se apuntó a la escuela Le Cordon Bleu.',
      'Pasó casi diez años escribiendo un libro de cocina francesa con dos amigas. Una editorial lo rechazó por ser demasiado largo.',
      'Se publicó en 1961, cuando ella tenía 49 años. Después triunfó en televisión y cambió cómo cocinaba todo un país.',
    ],
    lesson: 'Empezar tarde es mucho mejor que no empezar.',
    source: 'Smithsonian, National Museum of American History',
  },
  {
    id: 'kroc',
    emoji: '🍔',
    name: 'Ray Kroc',
    role: 'Empresario',
    title: 'Vendía batidoras con 52 años',
    story: [
      'Durante décadas, Ray Kroc tocó muchos palos: vendió vasos de papel, tocó el piano y vendió máquinas para hacer batidos.',
      'En 1954, con 52 años y diabetes, visitó un restaurante en California que le había comprado ocho máquinas. Era el de los hermanos McDonald.',
      'Vio algo que nadie veía y se lanzó a expandirlo. Lo que vino después lo conoce todo el mundo.',
    ],
    lesson: 'Tu gran oportunidad puede llegar cuando menos lo esperas. Que te pille preparado.',
    source: 'Autobiografía «Grinding It Out» (1977)',
  },
  {
    id: 'weihenmayer',
    emoji: '🏔️',
    name: 'Erik Weihenmayer',
    role: 'Alpinista',
    title: 'Ciego en la cima del Everest',
    story: [
      'Erik Weihenmayer perdió la vista a los 13 años por una enfermedad. Al principio se negaba a usar bastón o a aprender braille.',
      'Descubrió la escalada en un campamento para jóvenes ciegos y se enganchó. Aprendió a «leer» la roca con las manos y a seguir el sonido de una campanilla de su compañero.',
      'En 2001 se convirtió en el primer ciego en llegar a la cima del Everest. Después completó las siete cumbres más altas de cada continente.',
    ],
    lesson: 'Tus límites están más lejos de lo que crees.',
    source: 'Erik Weihenmayer, «Touch the Top of the World» (2001)',
  },
  {
    id: 'spielberg',
    emoji: '🎬',
    name: 'Steven Spielberg',
    role: 'Director de cine',
    title: 'La escuela de cine lo rechazó',
    story: [
      'Steven Spielberg grabó sus primeras películas de niño con la cámara de su padre. Tenía dislexia, aunque no se lo diagnosticaron hasta adulto.',
      'Quiso estudiar en la escuela de cine de la Universidad del Sur de California y lo rechazaron. Lo intentó más veces y tampoco entró.',
      'Siguió rodando por su cuenta y acabó dirigiendo «Tiburón», «E.T.» o «La lista de Schindler». Terminó su carrera universitaria en 2002, con 55 años.',
    ],
    lesson: 'Si no te abren la puerta, construye la tuya.',
    source: 'Entrevistas de Steven Spielberg; Universidad Estatal de California (2002)',
  },
  {
    id: 'gates',
    emoji: '💻',
    name: 'Bill Gates y Paul Allen',
    role: 'Fundadores de Microsoft',
    title: 'Su primera empresa fracasó',
    story: [
      'Antes de Microsoft, Bill Gates y Paul Allen crearon de adolescentes Traf-O-Data, una empresa que analizaba datos de tráfico. No funcionó.',
      'Gates ha contado que aquel fracaso les enseñó muchísimo sobre programar y sobre cómo se hace un producto.',
      'En 1975 fundaron Microsoft usando lo que habían aprendido.',
    ],
    lesson: 'Un fracaso no es tiempo perdido si aprendes de él.',
    source: 'Entrevistas de Bill Gates; Paul Allen, «Idea Man» (2011)',
  },
  {
    id: 'mandela',
    emoji: '✊',
    name: 'Nelson Mandela',
    role: 'Presidente de Sudáfrica',
    title: '27 años en prisión',
    story: [
      'Nelson Mandela pasó 27 años en la cárcel por luchar contra el apartheid, gran parte de ellos en una celda diminuta en Robben Island.',
      'Allí estudió, leyó y se preparó. Salió en 1990 sin buscar venganza.',
      'En 1994 se convirtió en el primer presidente negro de Sudáfrica y ayudó a unir a un país dividido.',
    ],
    lesson: '«Siempre parece imposible hasta que se hace».',
    source: 'Nelson Mandela Foundation; «El largo camino hacia la libertad» (1994)',
  },
  {
    id: 'phelps',
    emoji: '🏊',
    name: 'Michael Phelps',
    role: 'Nadador olímpico',
    title: 'Le dijeron que nunca se concentraría',
    story: [
      'A Michael Phelps le diagnosticaron TDAH a los 9 años. Su madre ha contado que una profesora le dijo que su hijo nunca sería capaz de concentrarse en nada.',
      'Encontró en la piscina el lugar donde canalizar toda esa energía. Entrenaba prácticamente todos los días del año.',
      'Ganó 28 medallas olímpicas, 23 de ellas de oro. Nadie en la historia ha ganado tantas.',
    ],
    lesson: 'Lo que otros ven como un defecto puede ser tu superpoder bien enfocado.',
    source: 'Entrevistas de Debbie y Michael Phelps; Comité Olímpico Internacional',
  },
  {
    id: 'stanlee',
    emoji: '🦸',
    name: 'Stan Lee',
    role: 'Creador de cómics',
    title: 'A punto de dejarlo a los 38',
    story: [
      'Stan Lee llevaba unos veinte años escribiendo cómics que no le llenaban y pensaba en dejarlo.',
      'Su mujer, Joan, le dijo que, ya que iba a dejarlo, escribiera por una vez el cómic que él quería escribir.',
      'En 1961, con 38 años, creó junto a Jack Kirby «Los 4 Fantásticos». Después llegaron Spider-Man, los X-Men y buena parte del universo Marvel.',
    ],
    lesson: 'Haz lo que de verdad quieres hacer. Lo peor que puede pasar es que funcione.',
    source: 'Stan Lee, «Excelsior!» (2002)',
  },
  {
    id: 'jackma',
    emoji: '🛒',
    name: 'Jack Ma',
    role: 'Fundador de Alibaba',
    title: 'Rechazado una y otra vez',
    story: [
      'Jack Ma suspendió dos veces el examen de acceso a la universidad en China. Él mismo ha contado que de 24 personas que se presentaron a un trabajo en KFC, solo lo rechazaron a él.',
      'Fue profesor de inglés con un sueldo muy bajo. En 1999 reunió a 17 amigos en su piso de Hangzhou para fundar Alibaba.',
      'Durante años la empresa estuvo a punto de cerrar. Acabó convirtiéndose en una de las más grandes del mundo.',
    ],
    lesson: 'El rechazo es información, no un veredicto.',
    source: 'Discursos y entrevistas de Jack Ma; historia oficial de Alibaba',
  },
]

/** Número de día absoluto (para que la historia cambie cada día y sea la misma todo el día). */
function dayNumber(day: DateKey) {
  const [y, m, d] = day.split('-').map(Number)
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000)
}

/** Historia del día: rota por toda la lista sin repetir hasta acabarla. */
export function storyOfTheDay(day: DateKey): Story {
  return STORIES[((dayNumber(day) % STORIES.length) + STORIES.length) % STORIES.length]
}

export const storyById = (id: string) => STORIES.find((s) => s.id === id)

/* ---------- Verdades: lo que no te cuenta el scroll ---------- */

export interface Truth {
  id: string
  emoji: string
  title: string
  text: string
  source: string
}

export const TRUTHS: Truth[] = [
  { id: 'semanas', emoji: '⏳', title: 'Tienes unas 4.000 semanas', text: 'Una vida de 80 años dura unas 4.000 semanas. Cada una que pasa ya no vuelve. ¿En qué quieres gastar la de esta semana?', source: 'Oliver Burkeman, «Cuatro mil semanas» (2021)' },
  { id: 'anios', emoji: '📱', title: '3 horas al día son 6 años', text: 'Si pasas 3 horas al día con el móvil, en 50 años son más de 54.000 horas: más de 6 años enteros mirando una pantalla.', source: 'Cálculo: 3 h × 365 días × 50 años' },
  { id: 'arrepentimiento', emoji: '🕯️', title: 'El arrepentimiento nº 1', text: 'Una enfermera de cuidados paliativos recogió lo que más lamentaban sus pacientes al final de su vida. Lo primero: «Ojalá hubiera tenido el valor de vivir la vida que quería, no la que otros esperaban de mí».', source: 'Bronnie Ware, «Los cinco mandamientos para tener una vida plena» (2011)' },
  { id: 'uno', emoji: '📈', title: 'El poder del 1 %', text: 'Si mejoras un 1 % cada día durante un año, acabas siendo unas 37 veces mejor (1,01³⁶⁵ ≈ 37,8). No necesitas un cambio enorme: necesitas no parar.', source: 'James Clear, «Hábitos atómicos» (2018)' },
  { id: 'seneca', emoji: '🏛️', title: 'No es que la vida sea corta', text: '«No tenemos poco tiempo, sino que perdemos mucho». Lo escribió Séneca hace casi 2.000 años, sin móviles. Imagina hoy.', source: 'Séneca, «Sobre la brevedad de la vida»' },
  { id: 'harvard', emoji: '❤️', title: 'Lo que de verdad te hace feliz', text: 'El estudio sobre la felicidad más largo de la historia sigue a cientos de personas desde 1938. Su gran conclusión: las buenas relaciones nos hacen más felices y más sanos. No los likes: las personas.', source: 'Estudio de Harvard sobre el Desarrollo Adulto (Robert Waldinger)' },
  { id: 'arena', emoji: '🏟️', title: 'El que está en la arena', text: '«No cuenta el crítico… El mérito es de quien está en la arena, con la cara manchada de polvo, sudor y sangre; de quien lo intenta». Deja de mirar la vida de otros y sal a la tuya.', source: 'Theodore Roosevelt, discurso en la Sorbona (1910)' },
  { id: 'marco', emoji: '⚔️', title: 'Podrías irte hoy', text: '«Podrías dejar la vida ahora mismo. Que eso determine lo que haces, lo que dices y lo que piensas». No para asustarte: para que no lo dejes todo para mañana.', source: 'Marco Aurelio, «Meditaciones» (II, 11)' },
  { id: 'algoritmo', emoji: '🎰', title: 'El scroll está diseñado para atraparte', text: 'El scroll infinito se inventó para que no encuentres un punto donde parar. Su propio creador ha dicho que se arrepiente. Tú decides cuándo parar.', source: 'Aza Raskin, creador del scroll infinito (BBC, 2018)' },
  { id: 'empezar', emoji: '🚀', title: 'No tienes que ser genial para empezar', text: 'Pero tienes que empezar para llegar a ser genial. Lo que haces hoy, aunque sea pequeño, es lo que construye a la persona que serás.', source: 'Frase atribuida a Zig Ziglar' },
]

export type FeedCard = { kind: 'story'; story: Story } | { kind: 'truth'; truth: Truth }

/**
 * Feed infinito: empieza por la historia del día y sigue con las demás en orden,
 * con una «verdad» cada 3 historias.
 */
export function buildFeed(day: DateKey, count: number): FeedCard[] {
  const start = STORIES.indexOf(storyOfTheDay(day))
  const t0 = ((dayNumber(day) % TRUTHS.length) + TRUTHS.length) % TRUTHS.length
  const out: FeedCard[] = []
  let si = 0
  let ti = 0
  while (out.length < count) {
    out.push({ kind: 'story', story: STORIES[(start + si++) % STORIES.length] })
    if (si % 3 === 0 && out.length < count) out.push({ kind: 'truth', truth: TRUTHS[(t0 + ti++) % TRUTHS.length] })
  }
  return out
}

/**
 * El gancho de cada historia: lo primero que ves, sin decir quién es.
 * La gracia está en adivinarlo antes de tocar.
 */
const HOOKS: Record<string, string> = {
  rowling: 'Madre soltera, viviendo de ayudas y con un libro que 12 editoriales rechazaron.',
  jordan: 'Con 15 años no lo cogieron en el equipo del instituto. Se fue a casa a llorar.',
  king: 'Trabajaba en una lavandería, tenía un clavo lleno de rechazos y tiró su novela a la basura.',
  sanders: 'Con 65 años, el negocio hundido y una pensión de 105 dólares. Se subió al coche con una receta.',
  hamilton: 'Con 13 años un tiburón le arrancó un brazo. Un mes después volvió al agua.',
  nadal: 'Con 19 años le dijeron que una lesión en el pie podía acabar con su carrera.',
  perales: 'Con 19 años perdió la movilidad de las piernas. Casi no sabía nadar.',
  ortega: 'Dejó el colegio a los 14 años para hacer recados en una camisería de A Coruña.',
  schultz: 'Habló con 242 inversores. 217 le dijeron que no.',
  acton: 'Twitter y Facebook lo rechazaron el mismo año. Cinco años después, uno de ellos le pagó una fortuna.',
  blakely: 'Suspendió el examen para estudiar Derecho y se pasó siete años vendiendo faxes puerta a puerta.',
  dyson: 'Cinco años en un cobertizo. 5.126 prototipos que no funcionaron.',
  airbnb: 'Sin usuarios y llenos de deudas, se pusieron a vender cajas de cereales para no cerrar.',
  jobs: 'Con 30 años lo echaron de la empresa que había fundado en un garaje.',
  messi: 'Con 10 años le dijeron que su cuerpo no crecería lo suficiente. Se pinchaba él mismo cada noche.',
  newport: 'Escribe libros, da clases en la universidad… y nunca ha tenido una red social.',
  sheeran: 'Dormía en el metro de Londres. Cuando llegó la fama, hizo algo que casi nadie se atreve: dejó el móvil.',
  kipchoge: 'Intentó algo que se creía imposible y se quedó a 25 segundos.',
  oprah: 'Nació en la pobreza y con 22 años la quitaron de las noticias porque «no encajaba».',
  disney: 'Su primer estudio quebró. Luego le robaron su personaje y a casi todo su equipo.',
  malala: 'Con 15 años le dispararon en la cabeza por querer ir al colegio.',
  frankl: 'Sobrevivió a Auschwitz y descubrió por qué algunos aguantaban y otros no.',
  hawking: 'Con 21 años le dieron dos años de vida. Vivió 55 más.',
  biles: 'La mejor de la historia en lo suyo. Y en plenos Juegos Olímpicos dijo: «Paro».',
  huffington: 'Se desmayó de agotamiento en su despacho y se rompió el pómulo contra la mesa.',
  ronaldo: 'Con 12 años se fue solo a otra ciudad y lloraba por las noches. Con 15 le operaron del corazón.',
  curie: 'En su país las mujeres no podían ir a la universidad. Así que estudió en una que era secreta.',
  gardner: 'Sin casa y con un hijo de un año. Algunas noches dormían en el baño de una estación de metro.',
  'estudio-redes': '¿Qué pasa si limitas tus redes a 10 minutos al día? Lo probaron con estudiantes.',
  marin: 'Eligió un deporte que en su país casi nadie practicaba. Con 14 años se fue sola a Madrid.',
  edison: 'Con 67 años vio arder el trabajo de toda su vida. Y llamó a su familia para que lo viera.',
  lincoln: 'Creció en una cabaña de troncos y perdió elección tras elección.',
  carrey: 'Su familia llegó a vivir en una furgoneta. Sin éxito todavía, se escribió un cheque de 10 millones.',
  stallone: 'Sin dinero, tuvo que vender a su perro. Luego rechazó una fortuna por su guion.',
  johnson: 'Lo echaron del equipo y volvió a casa de sus padres con 7 dólares en el bolsillo.',
  vujicic: 'Nació sin brazos ni piernas. De niño sentía que su vida no tenía sentido.',
  rudolph: 'De pequeña tuvo polio y le dijeron que quizá nunca caminaría con normalidad.',
  wang: 'No entró en el equipo olímpico. No la ascendieron. Con 40 años empezó de cero.',
  child: 'Con 37 años casi no sabía cocinar. Una editorial le rechazó su libro por ser demasiado largo.',
  kroc: 'Con 52 años, diabetes y vendiendo batidoras, entró en un restaurante de California.',
  weihenmayer: 'Perdió la vista a los 13 años. Acabó en el techo del mundo.',
  spielberg: 'Tenía dislexia y la escuela de cine lo rechazó más de una vez.',
  gates: 'Su primera empresa, montada de adolescentes, fue un fracaso.',
  mandela: '27 años en una cárcel. Y salió sin buscar venganza.',
  phelps: 'Una profesora dijo que ese niño nunca sería capaz de concentrarse en nada.',
  stanlee: 'Llevaba 20 años haciendo un trabajo que no le llenaba y estaba a punto de dejarlo.',
  jackma: 'Suspendió dos veces el examen de la universidad y lo rechazaron hasta en KFC.',
}

/** Gancho de una historia (si alguna no lo tiene, se usa el título). */
export const hookOf = (s: Story) => HOOKS[s.id] ?? s.title

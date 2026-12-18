/**
 * Public copy recovered from Spanish2Go sources documented in
 * `_research_out/spanish2go_migration/OFERTA_COMERCIAL_PUBLICA.md`
 * and refreshed scrapes of recursos gratuitos / landings (2026-12-15).
 * Do not invent commercial claims beyond that inventory.
 */

export const spanish2goContact = {
  email: 'info@spanish2go.online',
  phoneDisplay: '+34 675 077 589',
  phoneTel: '+34675077589',
} as const

export function advisoryMailto(subject = 'Solicitud de asesoría gratuita'): string {
  const params = new URLSearchParams({
    subject,
    body: 'Hola Sara,\n\nQuisiera agendar la sesión gratuita de 30 minutos para trazar una hoja de ruta de mi práctica docente.\n\nNombre:\nDisponibilidad aproximada:\n\nGracias.',
  })
  return `mailto:${spanish2goContact.email}?${params.toString()}`
}

export const homeValueProp = {
  eyebrow: 'Formación para profes de español no nativos',
  title: 'Español para llevar, hasta donde estés.',
  lead:
    'Perfeccioná tu español y tus clases creando comunidad para reciclarte constantemente junto a otros profes, como vos.',
} as const

export const nonNativeTeachers = {
  title: 'Formación para profesores no nativos',
  lead:
    'Spanish2Go nace como espacio para profes de español cuyo idioma nativo no es el español: un lugar seguro donde no existen las preguntas tontas.',
  pillars: [
    {
      title: 'Comunidad',
      text: 'Comunidad para profes de español no nativos, con participantes de más de 50 nacionalidades según la propuesta pública original.',
    },
    {
      title: 'Formación útil',
      text: 'Cursos y talleres pensados para aplicar en clase de forma inmediata, con énfasis en utilidad y practicidad.',
    },
    {
      title: 'Acompañamiento',
      text: 'Mentorías, talleres y espacios como Blabla2Go para no enseñar en soledad.',
    },
  ],
  painPoints: [
    'La “soledad del no nativo” y la sensación de no ser “suficientemente bueno”.',
    'Miedo al acento o a no conocer todas las palabras y expresiones actuales.',
    'Falta de un grupo donde poder ser profe y alumno al mismo tiempo.',
  ],
  pending: [
    'Programa empaquetado de “formación de profesores no nativos” distinto de los cursos ya inventariados.',
  ],
} as const

export const onlineCoursesOffer = {
  title: 'Cursos online a tu ritmo',
  lead:
    'Formaciones asíncronas para docentes ELE. El catálogo público de Academia muestra únicamente cursos publicados.',
  documentedCourses: [
    {
      title: 'Taller calentamientos top y cortos modernos',
      summary:
        'Taller práctico de calentamientos (actividades, juegos o herramientas sencillas) y selección de cortos modernos. Precio documentado: 40 EUR.',
    },
    {
      title: 'Mis 4 amigos del pasado: Un viaje pedagógico',
      summary:
        'Curso sobre los 4 pasados del español con storytelling y gramática cognitiva. Precio documentado: 150 EUR. 100% online, a tu ritmo.',
    },
  ],
  note: 'Los cursos importados desde Spanish2Go permanecen en borrador hasta publicación manual. No se publican automáticamente.',
} as const

export type EducationalPillSlug =
  | 'sindrome-del-impostor'
  | 'ensena-a-debatir'
  | 'hablar-por-los-codos'
  | 'primeros-pasos-en-espanol'
  | 'escuchar-sin-miedo'

export type EducationalPillAudience = 'student' | 'teacher'

export type EducationalPillItem = {
  slug: EducationalPillSlug
  href: `/pildoras-educativas/${EducationalPillSlug}`
  audience: EducationalPillAudience
  /** Marketing subscribe tag slug. */
  tagSlug: string
  title: string
  hubEyebrow: string
  text: string
  ctaLabel: string
  /** Primary download / join CTA target. */
  ctaHref: string
  ctaActionLabel: string
  questions: readonly string[]
  body: readonly string[]
  includes: readonly string[]
  closing?: string
  aboutSara?: readonly string[]
}

/** Free educational resources (hub + detail pages). */
export const educationalPillItems: readonly EducationalPillItem[] = [
  {
    slug: 'sindrome-del-impostor',
    href: '/pildoras-educativas/sindrome-del-impostor',
    audience: 'teacher',
    tagSlug: 'sindrome-del-impostor',
    title: 'Cuaderno sobre el síndrome del impostor',
    hubEyebrow: 'Recurso gratuito',
    text: 'Trucos para superar el síndrome del impostor + 6 modismos de regalo.',
    ctaLabel: 'Ver recurso',
    ctaHref: '/pildoras-educativas/sindrome-del-impostor#suscribirse',
    ctaActionLabel: '¡Lo quiero!',
    questions: [
      '¿Sientes que te da miedo que te hagan “la pregunta que no sabes responder”?',
      '¿Prefieres dar clase a alumnos principiantes por “miedo” a no estar a la altura?',
      '¿Alguna vez has sentido el famoso síndrome del impostor?',
      '¿Sientes que eso es una desventaja para encontrar trabajo?',
      '¿Te sientes más cómodo/a dando clases a niveles bajos?',
      '¿Te apetece perder ese miedo y abrazar la idea de ser nativo de la lengua de tus alumnos?',
      '¿Sientes que falta un espacio para hablar y debatir de estos temas?',
    ],
    body: [
      'Aquí podrás encontrar trucos para superar este famoso síndrome + 6 modismos de regalo.',
      'Si sos profesor/a de español no nativo, este cuaderno es para vos.',
      'Bienvenid@ a Spanish2Go, una academia online donde podés reciclarte y mejorar tu español junto a otros profesores como vos.',
      'Descargá este cuaderno para conocer más sobre el síndrome del impostor y practicá tu español con 6 modismos de regalo para entender mejor a los nativos.',
      'Unite a la comunidad y recibirás contenido gratuito de calidad cada 15 días.',
    ],
    includes: [
      'Cuaderno sobre el síndrome del impostor',
      '6 modismos de regalo',
      'Acceso a la comunidad y newsletter de Spanish2Go',
    ],
    closing:
      'Claves para profesores de español no nativos: di adiós al síndrome del impostor.',
    aboutSara: [
      '¡Hola! Mi nombre es Sara, la mentora de Spanish2Go.',
      'Te doy la bienvenida a la academia para profes de español no nativos.',
      'Aquí podés encontrar contenido y recursos de calidad, diseñados para vos.',
    ],
  },
  {
    slug: 'ensena-a-debatir',
    href: '/pildoras-educativas/ensena-a-debatir',
    audience: 'teacher',
    tagSlug: 'ensena-a-debatir',
    title: 'Enseña a tus alumnos a debatir como un nativo',
    hubEyebrow: 'Ebook gratuito',
    text: 'Frases para opinar, acuerdo/desacuerdo, coletillas, trucos de debate y 12 fotos para debates exprés.',
    ctaLabel: 'Ver recurso',
    ctaHref: '/pildoras-educativas/ensena-a-debatir#suscribirse',
    ctaActionLabel: '¡Wow, me lo descargo!',
    questions: [
      '¿Sientes que siempre usás las mismas palabras o frases para debatir?',
      '¿A tus alumnos les cuesta enlazar opiniones de forma coherente?',
    ],
    body: [
      '¡Hola profe! Bienvenido/a a la comunidad para profes de español no nativos.',
      'He creado este súper ebook para vos, para llevar a tus clases y para ampliar también tu vocabulario.',
      'Descargá el cuaderno gratuito y unite a la comunidad de Spanish2Go para profes de español no nativos.',
    ],
    includes: [
      'Frases para pedir y expresar una opinión',
      'Frases para mostrar acuerdo y desacuerdo',
      'Frases “coletilla”',
      'Trucos para un debate pro',
      '12 fotos para debates exprés + ficha de regalo',
    ],
    closing: 'Contenido molón y de calidad para llevar a clase.',
  },
  {
    slug: 'hablar-por-los-codos',
    href: '/pildoras-educativas/hablar-por-los-codos',
    audience: 'teacher',
    tagSlug: 'hablar-por-los-codos',
    title: 'Ebook para hablar por los codos',
    hubEyebrow: 'Ebook gratuito',
    text: '50 modismos organizados, 5 historias en contexto, 1 poema y 1 acróstico para llevar a clase.',
    ctaLabel: 'Ver recurso',
    ctaHref: '/pildoras-educativas/hablar-por-los-codos#suscribirse',
    ctaActionLabel: 'Quiero el ebook',
    questions: [
      '¿Puede que te comuniques perfectamente en español y no tengas problemas para hacerte entender… y aun así te cueste encontrar expresiones avanzadas para trabajar en clase?',
    ],
    body: [
      'Bienvenido/a a la primera comunidad para profes de español no nativos.',
      'Por eso he creado este súper ebook para vos, para llevar a tus clases y para ampliar también tu vocabulario.',
    ],
    includes: [
      '50 modismos organizados (amor, partes del cuerpo, animales, dinero y personalidades)',
      '5 historias (1 por cada categoría) con los modismos en contexto',
      '1 poema y 1 acróstico para trabajar con tu alumnado',
    ],
  },
  {
    slug: 'primeros-pasos-en-espanol',
    href: '/pildoras-educativas/primeros-pasos-en-espanol',
    audience: 'student',
    tagSlug: 'newsletter',
    title: 'Primeros pasos en español',
    hubEyebrow: 'Recurso gratuito',
    text: 'Guía corta para empezar a estudiar español con confianza: rutinas, vocabulario útil y errores frecuentes.',
    ctaLabel: 'Ver recurso',
    ctaHref: '/pildoras-educativas/primeros-pasos-en-espanol#suscribirse',
    ctaActionLabel: 'Quiero el recurso',
    questions: [
      '¿Estás empezando a estudiar español y no sabés por dónde arrancar?',
      '¿Te cuesta mantener una rutina de estudio realista?',
    ],
    body: [
      'Esta píldora está pensada para estudiantes: sin jerga docente, con pasos claros.',
      'Suscribite para recibir el recurso y tips cortos en tu correo.',
    ],
    includes: [
      'Rutina semanal sugerida',
      'Lista de vocabulario de supervivencia',
      'Consejos para practicar speaking sin miedo',
    ],
  },
  {
    slug: 'escuchar-sin-miedo',
    href: '/pildoras-educativas/escuchar-sin-miedo',
    audience: 'student',
    tagSlug: 'newsletter',
    title: 'Escuchar sin miedo',
    hubEyebrow: 'Recurso gratuito',
    text: 'Estrategias para mejorar la comprensión oral con podcasts, series y conversaciones reales.',
    ctaLabel: 'Ver recurso',
    ctaHref: '/pildoras-educativas/escuchar-sin-miedo#suscribirse',
    ctaActionLabel: 'Quiero el recurso',
    questions: [
      '¿Sentís que “entendés poco” cuando hablan rápido?',
      '¿Querés practicar listening sin frustrarte?',
    ],
    body: [
      'Aprendé a entrenar el oído con micro-prácticas de 10 minutos.',
      'Unite a la newsletter de estudiantes para recibir el material.',
    ],
    includes: [
      'Plan de listening de 2 semanas',
      'Checklist de comprensión',
      'Recomendaciones de input comprensible',
    ],
  },
] as const

export const educationalPills = {
  title: 'Píldoras educativas',
  namingNote:
    'Recursos gratuitos y ebooks cortos. El contenido cambia según estudies o enseñes.',
  hubLead:
    'Elegí un recurso para ver el contenido y descargarlo o unirte a la comunidad.',
  items: educationalPillItems,
  pending: [] as const,
} as const

export function getEducationalPill(
  slug: string,
): EducationalPillItem | undefined {
  return educationalPillItems.find((item) => item.slug === slug)
}

export function educationalPillsForAudience(
  audience: EducationalPillAudience | null | undefined,
): EducationalPillItem[] {
  const effective = audience === 'student' ? 'student' : 'teacher'
  return educationalPillItems.filter((item) => item.audience === effective)
}

export const mentorship = {
  title: 'Mentorías individuales',
  lead:
    'Acompañamiento 1:1 para mejorar tu español y tu práctica docente, más allá de los cursos a tu ritmo.',
  points: [
    'Las landings originales mencionan mentorías como parte del recorrido con Sara.',
    'En la oferta de cursos se presentan clases a medida: duración 1 hora, plataforma Zoom, participación 100%.',
    'Si lo tuyo no son las grupales ni los cursos a tu ritmo, también podés mejorar tu español directamente con sesiones privadas.',
  ],
  freeSession:
    'Hay una sesión gratuita documentada de 30 minutos para ver qué necesitás y trazar una hoja de ruta de tu práctica docente.',
  pending: [
    'Precios y packs de mentoría 1:1 no están publicados de forma completa en las fuentes capturadas.',
    'Reserva automática: Spanish2Go usaba Booking Calendar; Academia aún no expone disponibilidad ni confirma reservas públicas.',
  ],
} as const

/**
 * Public Blabla2Go offer copy scraped from spanish2go.online/blabla2go
 * (2026-12-14 via Scrapling). Prices/dates reflect the published 6ª edición;
 * enrollment still uses the external Stripe Payment Link until platform checkout.
 */
export const blabla2go = {
  title: 'Blabla2Go',
  eyebrow: '6ª edición · Marzo 2026',
  lead:
    'Este marzo 2026 vuelve Blabla2Go: un espacio privado y exclusivo para profes de español no nativos que quieren reciclar su español con temas actuales y compartir con colegas que tienen las mismas inquietudes.',
  audienceQuestions: [
    '¿Sentís que no tenés espacios creados exclusivamente para vos?',
    '¿Te apetece ponerte a prueba y reciclar tu español con temas actuales?',
    '¿Te gustaría compartir con otros profes no nativos las mismas dudas e inseguridades?',
  ],
  testimonials: [
    'Me encanta la energía, pasión y alegría que transmites.',
    'Gracias por crear un espacio único, nuevo y diferente.',
    'Es increíble todo lo que he aprendido contigo y lo fácil que lo haces.',
    'Por fin los profes no nativos tenemos un espacio donde no hay dudas tontas.',
  ],
  tagline:
    'Prepárate para hablar por los codos y tener tu grupo privado junto a otros profes no nativos, desde cualquier parte del mundo.',
  whatItIs: [
    'Espacio privado y exclusivo para profes de español no nativos que se toman en serio su trabajo y quieren reciclar su español.',
    'Una vez al mes nos reunimos 2 horas para hablar por los codos: sesiones guiadas con material incluido.',
    'Comunidad privada en un grupo de WhatsApp.',
    'Cada sesión trata un tema diferente, fresco, divertido y útil.',
    'No tenés que preparar nada: solo aprender, practicar y ponerte a prueba.',
  ],
  howItWorks: [
    'Encuentro mensual de 2 horas: un reto al mes para dedicártelo a vos, sin que sea una carga diaria.',
    'WhatsApp privado con tus compañeras/os para compartir, resolver dudas y sentirte acompañada/o.',
    'Blabla-reunión el último miércoles de cada mes. Primera sesión: miércoles 25 de marzo a las 20:30 (hora española).',
    'Por pertenecer a la comunidad: 10% de descuento en todas las formaciones.',
  ],
  price: {
    label: 'Precio por los 3 meses',
    amount: '62 €',
    note: 'IVA incluido. Edición de 3 meses.',
  },
  commitments: [
    'Cada edición dura 3 meses.',
    'Aunque el precio suba en próximas ediciones, este precio se mantiene durante 1 año si renovás otros 3 meses.',
    'Sin compromiso anual: si te gusta te quedás; si no, no.',
  ],
  ifYouMissLive: [
    'Tendrás la grabación para siempre y podés verla cuando tengas un rato.',
    'Acceso a todos los materiales de la sesión.',
    'Podés seguir compartiendo experiencia y dudas en el WhatsApp privado.',
  ],
  aboutSara: [
    'Detrás está Sara García Fuster, emprendeprofe nómada.',
    'Puede que ya hayas participado en alguna mentoría, taller o webinario suyo.',
    'Unirte es un compromiso mensual con tu español y con la calidad de tu enseñanza.',
  ],
  closing:
    'Bienvenidas/os al lugar donde podés ser profe y alumno/a al mismo tiempo.',
  /** Published Stripe Payment Link from the source landing (external until MEM checkout). */
  enrollUrl: 'https://buy.stripe.com/fZueVddacgq98iU12D0kE0a',
  enrollLabel: 'Me apunto a Blabla2Go',
  sourceUrl: 'https://spanish2go.online/blabla2go/',
  notAssumed: [
    'No es un curso asíncrono del LMS.',
    'No es únicamente un podcast.',
    'No es una aplicación móvil.',
    'La inscripción en plataforma propia aún no está automatizada: el pago vigente sale por el enlace Stripe publicado en Spanish2Go.',
  ],
  commercialNote: '',
  pending: [
    'Inscripción y cobro nativos en spanish2go (hoy: Payment Link externo de Stripe).',
    'Calendario de sesiones y grabaciones dentro del dashboard del alumno.',
  ],
} as const

export const freeAdvisory = {
  title: 'Asesoría gratuita de 30 minutos',
  lead:
    'Una sesión privada enfocada en vos: qué necesitás y cómo trazar una hoja de ruta para mejorar tu práctica docente.',
  bullets: [
    'Duración documentada: 30 minutos.',
    'Enfocada en diagnóstico y hoja de ruta, no en una clase completa.',
    'Pensada para profes que quieren orientación antes de elegir formación o mentoría.',
  ],
  pending: [
    'Calendario de reservas y confirmación automática (no integrado en Academia).',
    'No se simulan turnos ni mensajes de “reserva confirmada”.',
  ],
} as const

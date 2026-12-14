/**
 * Public copy recovered from Spanish2Go sources documented in
 * `_research_out/spanish2go_migration/OFERTA_COMERCIAL_PUBLICA.md`.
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

export const educationalPills = {
  title: 'Píldoras educativas',
  namingNote:
    'En el sitio original de Spanish2Go no aparece el nombre “píldoras educativas”. Lo documentado son recursos gratuitos y ebooks cortos. En Academia usamos esta sección para presentarlos.',
  items: [
    {
      title: 'Cuaderno del síndrome del impostor',
      text: 'Trucos para superar el síndrome del impostor, con 6 modismos de regalo (recursos gratuitos).',
      source: 'https://spanish2go.online/recursos-gratuitos/',
    },
    {
      title: 'Enseña a debatir como un nativo',
      text: 'Ebook con frases para opinar, acuerdo/desacuerdo, coletillas, trucos de debate y 12 fotos para debates exprés.',
      source: 'https://spanish2go.online/ensena-a-tus-alumnos-a-debatir-como-un-nativo/',
    },
    {
      title: 'Ebook para hablar por los codos',
      text: '50 modismos organizados, 5 historias en contexto, 1 poema y 1 acróstico para llevar a clase.',
      source: 'https://spanish2go.online/ebook-para-hablar-por-los-codos/',
    },
  ],
  pending: [
    'Archivos PDF/ebooks no migrados a Academia (sin descargas inventadas).',
    'Modelo de contenidos “píldora” dedicado: Academia no tiene un CMS público aparte del LMS de cursos online.',
  ],
} as const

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
  commercialNote:
    'Datos de la 6ª edición publicados en spanish2go.online (marzo 2026, 62 € / 3 meses IVA incl.). Precio, fechas y plazas pueden cambiar en ediciones futuras; no inventamos cupos.',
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

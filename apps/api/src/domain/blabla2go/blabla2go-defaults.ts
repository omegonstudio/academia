import type { Blabla2GoOfferValues } from './blabla2go-types.js';

/**
 * Published 6ª edición (marzo 2026), scraped from spanish2go.online/blabla2go.
 * Used to create the singleton on an empty database; the migration backfills
 * the same values. After that the database row is the source of truth and
 * staff edit it from `/dashboard/blabla2go`.
 */
export function blabla2goDefaultOffer(): Blabla2GoOfferValues {
  return {
    editionLabel: '6ª edición · Marzo 2026',
    title: 'Blabla2Go',
    lead: 'Este marzo 2026 vuelve Blabla2Go: un espacio privado y exclusivo para profes de español no nativos que quieren reciclar su español con temas actuales y compartir con colegas que tienen las mismas inquietudes.',
    priceLabel: 'Precio por los 3 meses',
    priceAmountMinor: 6200n,
    currency: 'EUR',
    priceNote: 'IVA incluido. Edición de 3 meses.',
    durationLabel: '3 meses',
    firstSessionDate: '2026-03-25',
    firstSessionTime: '20:30',
    timezoneLabel: 'hora española',
    scheduleSummary: 'Último miércoles de cada mes',
    enrollUrl: 'https://buy.stripe.com/fZueVddacgq98iU12D0kE0a',
    enrollLabel: 'Me apunto a Blabla2Go',
    sourceUrl: 'https://spanish2go.online/blabla2go/',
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
  };
}

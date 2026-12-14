-- Blabla2Go landing content singleton (DECISIONS #67).
-- Admin-editable marketing copy + commercial facts. No booking/checkout.

CREATE TABLE "blabla2go_offers" (
    "id" VARCHAR(16) NOT NULL,
    "edition_label" VARCHAR(160) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "lead" TEXT NOT NULL,
    "price_label" VARCHAR(120) NOT NULL,
    "price_amount_minor" BIGINT NOT NULL,
    "currency" "finance_currency" NOT NULL DEFAULT 'EUR',
    "price_note" TEXT NOT NULL DEFAULT '',
    "duration_label" VARCHAR(120) NOT NULL,
    "first_session_date" DATE,
    "first_session_time" VARCHAR(5),
    "timezone_label" VARCHAR(120) NOT NULL,
    "schedule_summary" VARCHAR(160) NOT NULL,
    "enroll_url" VARCHAR(500) NOT NULL,
    "enroll_label" VARCHAR(120) NOT NULL,
    "source_url" VARCHAR(500),
    "audience_questions" JSONB NOT NULL DEFAULT '[]',
    "testimonials" JSONB NOT NULL DEFAULT '[]',
    "what_it_is" JSONB NOT NULL DEFAULT '[]',
    "how_it_works" JSONB NOT NULL DEFAULT '[]',
    "commitments" JSONB NOT NULL DEFAULT '[]',
    "if_you_miss_live" JSONB NOT NULL DEFAULT '[]',
    "about_sara" JSONB NOT NULL DEFAULT '[]',
    "not_assumed" JSONB NOT NULL DEFAULT '[]',
    "pending" JSONB NOT NULL DEFAULT '[]',
    "tagline" TEXT NOT NULL,
    "closing" TEXT NOT NULL,
    "commercial_note" TEXT NOT NULL,
    "updated_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blabla2go_offers_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "blabla2go_offers"
  ADD CONSTRAINT "blabla2go_offers_singleton_check"
    CHECK ("id" = 'singleton'),
  ADD CONSTRAINT "blabla2go_offers_price_positive_check"
    CHECK ("price_amount_minor" > 0),
  ADD CONSTRAINT "blabla2go_offers_updated_by_user_id_fkey"
    FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "blabla2go_offers" (
  "id", "edition_label", "title", "lead",
  "price_label", "price_amount_minor", "currency", "price_note",
  "duration_label", "first_session_date", "first_session_time",
  "timezone_label", "schedule_summary",
  "enroll_url", "enroll_label", "source_url",
  "audience_questions", "testimonials", "what_it_is", "how_it_works",
  "commitments", "if_you_miss_live", "about_sara", "not_assumed", "pending",
  "tagline", "closing", "commercial_note", "updated_at"
) VALUES (
  'singleton',
  '6ª edición · Marzo 2026',
  'Blabla2Go',
  'Este marzo 2026 vuelve Blabla2Go: un espacio privado y exclusivo para profes de español no nativos que quieren reciclar su español con temas actuales y compartir con colegas que tienen las mismas inquietudes.',
  'Precio por los 3 meses',
  6200,
  'EUR',
  'IVA incluido. Edición de 3 meses.',
  '3 meses',
  DATE '2026-03-25',
  '20:30',
  'hora española',
  'Último miércoles de cada mes',
  'https://buy.stripe.com/fZueVddacgq98iU12D0kE0a',
  'Me apunto a Blabla2Go',
  'https://spanish2go.online/blabla2go/',
  '["¿Sentís que no tenés espacios creados exclusivamente para vos?", "¿Te apetece ponerte a prueba y reciclar tu español con temas actuales?", "¿Te gustaría compartir con otros profes no nativos las mismas dudas e inseguridades?"]'::jsonb,
  '["Me encanta la energía, pasión y alegría que transmites.", "Gracias por crear un espacio único, nuevo y diferente.", "Es increíble todo lo que he aprendido contigo y lo fácil que lo haces.", "Por fin los profes no nativos tenemos un espacio donde no hay dudas tontas."]'::jsonb,
  '["Espacio privado y exclusivo para profes de español no nativos que se toman en serio su trabajo y quieren reciclar su español.", "Una vez al mes nos reunimos 2 horas para hablar por los codos: sesiones guiadas con material incluido.", "Comunidad privada en un grupo de WhatsApp.", "Cada sesión trata un tema diferente, fresco, divertido y útil.", "No tenés que preparar nada: solo aprender, practicar y ponerte a prueba."]'::jsonb,
  '["Encuentro mensual de 2 horas: un reto al mes para dedicártelo a vos, sin que sea una carga diaria.", "WhatsApp privado con tus compañeras/os para compartir, resolver dudas y sentirte acompañada/o.", "Blabla-reunión el último miércoles de cada mes. Primera sesión: miércoles 25 de marzo a las 20:30 (hora española).", "Por pertenecer a la comunidad: 10% de descuento en todas las formaciones."]'::jsonb,
  '["Cada edición dura 3 meses.", "Aunque el precio suba en próximas ediciones, este precio se mantiene durante 1 año si renovás otros 3 meses.", "Sin compromiso anual: si te gusta te quedás; si no, no."]'::jsonb,
  '["Tendrás la grabación para siempre y podés verla cuando tengas un rato.", "Acceso a todos los materiales de la sesión.", "Podés seguir compartiendo experiencia y dudas en el WhatsApp privado."]'::jsonb,
  '["Detrás está Sara García Fuster, emprendeprofe nómada.", "Puede que ya hayas participado en alguna mentoría, taller o webinario suyo.", "Unirte es un compromiso mensual con tu español y con la calidad de tu enseñanza."]'::jsonb,
  '["No es un curso asíncrono del LMS.", "No es únicamente un podcast.", "No es una aplicación móvil.", "La inscripción en plataforma propia aún no está automatizada: el pago vigente sale por el enlace Stripe publicado en Spanish2Go."]'::jsonb,
  '["Inscripción y cobro nativos en spanish2go (hoy: Payment Link externo de Stripe).", "Calendario de sesiones y grabaciones dentro del dashboard del alumno."]'::jsonb,
  'Prepárate para hablar por los codos y tener tu grupo privado junto a otros profes no nativos, desde cualquier parte del mundo.',
  'Bienvenidas/os al lugar donde podés ser profe y alumno/a al mismo tiempo.',
  'Datos de la 6ª edición publicados en spanish2go.online (marzo 2026, 62 € / 3 meses IVA incl.). Precio, fechas y plazas pueden cambiar en ediciones futuras; no inventamos cupos.',
  CURRENT_TIMESTAMP
);

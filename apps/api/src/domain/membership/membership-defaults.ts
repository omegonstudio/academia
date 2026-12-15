import type { CreateMembershipPlanInput } from './membership-types.js';

/**
 * Seed values for the Nivel Plata catalog (#65), previously UI-only constants.
 * Prices in EUR minor units (cents). Applied once per missing `code`; later
 * admin edits are never overwritten by bootstrap.
 */
export const DEFAULT_MEMBERSHIP_PLANS: ReadonlyArray<
  CreateMembershipPlanInput & { sortOrder: number }
> = [
  {
    code: 'monthly',
    name: 'Mensual',
    billingPeriod: 'MONTH',
    amountMinor: 3100n,
    currency: 'EUR',
    highlights: [
      'Flexibilidad máxima',
      'Sin devolución del mes en curso',
      'Precio protegido mientras no canceles',
      'Permite pausa',
    ],
    isRecommended: false,
    sortOrder: 0,
  },
  {
    code: 'quarterly',
    name: 'Trimestral',
    billingPeriod: 'QUARTER',
    amountMinor: 5115n,
    currency: 'EUR',
    monthlyEquivalentMinor: 1705n,
    savingsPercent: 45,
    highlights: [
      'Facturación cada 3 meses',
      'Devolución durante 7 días',
      'Precio protegido mientras no canceles',
      'Permite pausa',
    ],
    isRecommended: false,
    sortOrder: 1,
  },
  {
    code: 'annual',
    name: 'Anual',
    billingPeriod: 'YEAR',
    amountMinor: 18600n,
    currency: 'EUR',
    monthlyEquivalentMinor: 1550n,
    savingsPercent: 50,
    highlights: [
      'Facturación anual',
      'Devolución durante 7 días',
      'Precio protegido mientras no canceles',
      'Permite pausa',
    ],
    isRecommended: true,
    sortOrder: 2,
  },
];

/**
 * Benefits shared by every Nivel Plata plan. Server-owned constant for now
 * (#65 allows this instead of a MembershipCatalogSettings singleton).
 */
export const MEMBERSHIP_BENEFITS: readonly string[] = [
  'Aproximadamente 10 cursos y herramientas',
  'El español paso a paso',
  'Conjugador',
  'Simulador de vida real',
  'Pronunciador',
  'Dictador',
  'Transcripciones y ejercicios de YouTube y pódcast',
  'Clases de conversación en vivo',
  'Resolución de dudas en vivo',
  'Archivo de grabaciones',
  'Sala Zoom 24 h para practicar entre alumnos',
  'Comunidad Telegram',
  'Quizzes diarios',
  'Gamificación con puntos, logros y ranking',
  'Acceso multidispositivo',
];

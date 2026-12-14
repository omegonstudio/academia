import { z } from 'zod';
import {
  financeCurrencySchema,
  nonNegativeMoneyMinorStringSchema,
} from './finance.js';

/**
 * Blabla2Go public offer (admin-editable singleton, DECISIONS #67).
 *
 * Marketing copy + commercial facts (price, duration, first session, cadence)
 * live in one database row so SUPER_ADMIN / DIRECTOR can update the next
 * edition without a deploy. This is landing content, not a checkout: the
 * enroll link stays an external https URL (no fake booking).
 *
 * Money follows the Finance convention: integer minor units serialized as
 * decimal strings.
 */

export const BLABLA2GO_SHORT_TEXT_MAX_LENGTH = 160;
export const BLABLA2GO_LABEL_MAX_LENGTH = 120;
export const BLABLA2GO_LEAD_MAX_LENGTH = 1200;
export const BLABLA2GO_TEXT_MAX_LENGTH = 1000;
export const BLABLA2GO_URL_MAX_LENGTH = 500;
export const BLABLA2GO_LIST_ITEM_MAX_LENGTH = 600;
export const BLABLA2GO_LIST_MAX_ITEMS = 20;
export const BLABLA2GO_AMOUNT_MAX_DIGITS = 9;

/** Copy blocks edited one bullet per line in the admin UI. */
export const BLABLA2GO_LIST_FIELDS = [
  'audienceQuestions',
  'testimonials',
  'whatItIs',
  'howItWorks',
  'commitments',
  'ifYouMissLive',
  'aboutSara',
  'notAssumed',
  'pending',
] as const;
export type Blabla2GoListField = (typeof BLABLA2GO_LIST_FIELDS)[number];

const requiredText = (max: number) => z.string().trim().min(1).max(max);

const httpsUrlSchema = z
  .string()
  .trim()
  .max(BLABLA2GO_URL_MAX_LENGTH)
  .refine(
    (value) => {
      try {
        return new URL(value).protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Must be a valid https URL.' },
  );

const positiveAmountMinorStringSchema = nonNegativeMoneyMinorStringSchema
  .max(BLABLA2GO_AMOUNT_MAX_DIGITS)
  .refine((value) => BigInt(value) > 0n, {
    message: 'Amount must be greater than zero.',
  });

/** `YYYY-MM-DD`, must be a real calendar date. */
export const blabla2goDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD.')
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  }, 'Not a real calendar date.');

/** `HH:mm` 24h. */
export const blabla2goTimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:mm (24h).');

const listSchema = z
  .array(requiredText(BLABLA2GO_LIST_ITEM_MAX_LENGTH))
  .max(BLABLA2GO_LIST_MAX_ITEMS);

/** Fields every consumer (public + admin) sees. */
const blabla2goOfferContentShape = {
  editionLabel: z.string(),
  title: z.string(),
  lead: z.string(),
  priceLabel: z.string(),
  priceAmountMinor: nonNegativeMoneyMinorStringSchema,
  currency: financeCurrencySchema,
  priceNote: z.string(),
  durationLabel: z.string(),
  firstSessionDate: z.string().nullable(),
  firstSessionTime: z.string().nullable(),
  timezoneLabel: z.string(),
  scheduleSummary: z.string(),
  enrollUrl: z.string(),
  enrollLabel: z.string(),
  sourceUrl: z.string().nullable(),
  audienceQuestions: z.array(z.string()),
  testimonials: z.array(z.string()),
  tagline: z.string(),
  whatItIs: z.array(z.string()),
  howItWorks: z.array(z.string()),
  commitments: z.array(z.string()),
  ifYouMissLive: z.array(z.string()),
  aboutSara: z.array(z.string()),
  closing: z.string(),
  notAssumed: z.array(z.string()),
  commercialNote: z.string(),
  pending: z.array(z.string()),
  updatedAt: z.string().datetime(),
};

/** `GET /public/blabla2go` — no auth, no actor information. */
export const publicBlabla2goOfferSchema = z.object(blabla2goOfferContentShape);
export type PublicBlabla2goOffer = z.infer<typeof publicBlabla2goOfferSchema>;

export const publicBlabla2goOfferResponseSchema = z.object({
  offer: publicBlabla2goOfferSchema,
});
export type PublicBlabla2goOfferResponse = z.infer<
  typeof publicBlabla2goOfferResponseSchema
>;

/** `GET|PATCH /blabla2go/offer` — staff view, includes last editor id. */
export const blabla2goOfferSchema = z.object({
  ...blabla2goOfferContentShape,
  updatedByUserId: z.string().nullable(),
});
export type Blabla2goOffer = z.infer<typeof blabla2goOfferSchema>;

export const blabla2goOfferResponseSchema = z.object({
  offer: blabla2goOfferSchema,
});
export type Blabla2goOfferResponse = z.infer<
  typeof blabla2goOfferResponseSchema
>;

/**
 * PATCH body: every field optional, at least one required. Required text
 * fields can never be blanked; lists may be emptied (section hidden) but each
 * item is non-empty and length-capped.
 */
export const updateBlabla2goOfferRequestSchema = z
  .object({
    editionLabel: requiredText(BLABLA2GO_SHORT_TEXT_MAX_LENGTH).optional(),
    title: requiredText(BLABLA2GO_SHORT_TEXT_MAX_LENGTH).optional(),
    lead: requiredText(BLABLA2GO_LEAD_MAX_LENGTH).optional(),
    priceLabel: requiredText(BLABLA2GO_LABEL_MAX_LENGTH).optional(),
    priceAmountMinor: positiveAmountMinorStringSchema.optional(),
    currency: financeCurrencySchema.optional(),
    priceNote: z.string().trim().max(BLABLA2GO_TEXT_MAX_LENGTH).optional(),
    durationLabel: requiredText(BLABLA2GO_LABEL_MAX_LENGTH).optional(),
    firstSessionDate: blabla2goDateSchema.nullable().optional(),
    firstSessionTime: blabla2goTimeSchema.nullable().optional(),
    timezoneLabel: requiredText(BLABLA2GO_LABEL_MAX_LENGTH).optional(),
    scheduleSummary: requiredText(BLABLA2GO_SHORT_TEXT_MAX_LENGTH).optional(),
    enrollUrl: httpsUrlSchema.optional(),
    enrollLabel: requiredText(BLABLA2GO_LABEL_MAX_LENGTH).optional(),
    sourceUrl: httpsUrlSchema.nullable().optional(),
    audienceQuestions: listSchema.optional(),
    testimonials: listSchema.optional(),
    tagline: requiredText(BLABLA2GO_TEXT_MAX_LENGTH).optional(),
    whatItIs: listSchema.optional(),
    howItWorks: listSchema.optional(),
    commitments: listSchema.optional(),
    ifYouMissLive: listSchema.optional(),
    aboutSara: listSchema.optional(),
    closing: requiredText(BLABLA2GO_TEXT_MAX_LENGTH).optional(),
    notAssumed: listSchema.optional(),
    commercialNote: requiredText(BLABLA2GO_TEXT_MAX_LENGTH).optional(),
    pending: listSchema.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required.',
  });

export type UpdateBlabla2goOfferRequest = z.infer<
  typeof updateBlabla2goOfferRequestSchema
>;

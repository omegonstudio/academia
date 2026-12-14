import type { FinanceCurrency } from '@academia/shared';

/** Singleton row key (DECISIONS #67). */
export const BLABLA2GO_OFFER_ID = 'singleton';

/** Editable values (everything except bookkeeping). Money is bigint minor units. */
export interface Blabla2GoOfferValues {
  editionLabel: string;
  title: string;
  lead: string;
  priceLabel: string;
  priceAmountMinor: bigint;
  currency: FinanceCurrency;
  priceNote: string;
  durationLabel: string;
  /** `YYYY-MM-DD` or null. */
  firstSessionDate: string | null;
  /** `HH:mm` or null. */
  firstSessionTime: string | null;
  timezoneLabel: string;
  scheduleSummary: string;
  enrollUrl: string;
  enrollLabel: string;
  sourceUrl: string | null;
  audienceQuestions: string[];
  testimonials: string[];
  tagline: string;
  whatItIs: string[];
  howItWorks: string[];
  commitments: string[];
  ifYouMissLive: string[];
  aboutSara: string[];
  closing: string;
  notAssumed: string[];
  commercialNote: string;
  pending: string[];
}

export interface Blabla2GoOfferRecord extends Blabla2GoOfferValues {
  updatedByUserId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type Blabla2GoOfferPatch = Partial<Blabla2GoOfferValues>;

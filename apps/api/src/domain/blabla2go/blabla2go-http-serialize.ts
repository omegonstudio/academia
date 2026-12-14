import {
  moneyMinorToString,
  type Blabla2goOffer,
  type PublicBlabla2goOffer,
} from '@academia/shared';
import type { Blabla2GoOfferRecord } from './blabla2go-types.js';

export function toPublicBlabla2goOfferDto(
  record: Blabla2GoOfferRecord,
): PublicBlabla2goOffer {
  return {
    editionLabel: record.editionLabel,
    title: record.title,
    lead: record.lead,
    priceLabel: record.priceLabel,
    priceAmountMinor: moneyMinorToString(record.priceAmountMinor),
    currency: record.currency,
    priceNote: record.priceNote,
    durationLabel: record.durationLabel,
    firstSessionDate: record.firstSessionDate,
    firstSessionTime: record.firstSessionTime,
    timezoneLabel: record.timezoneLabel,
    scheduleSummary: record.scheduleSummary,
    enrollUrl: record.enrollUrl,
    enrollLabel: record.enrollLabel,
    sourceUrl: record.sourceUrl,
    audienceQuestions: [...record.audienceQuestions],
    testimonials: [...record.testimonials],
    tagline: record.tagline,
    whatItIs: [...record.whatItIs],
    howItWorks: [...record.howItWorks],
    commitments: [...record.commitments],
    ifYouMissLive: [...record.ifYouMissLive],
    aboutSara: [...record.aboutSara],
    closing: record.closing,
    notAssumed: [...record.notAssumed],
    commercialNote: record.commercialNote,
    pending: [...record.pending],
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toBlabla2goOfferDto(
  record: Blabla2GoOfferRecord,
): Blabla2goOffer {
  return {
    ...toPublicBlabla2goOfferDto(record),
    updatedByUserId: record.updatedByUserId,
  };
}

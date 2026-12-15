import type { Prisma } from '../../generated/prisma/client.js';
import type { Database } from '../../lib/prisma.js';
import type { Blabla2GoOfferStore } from './blabla2go-store.js';
import {
  BLABLA2GO_OFFER_ID,
  type Blabla2GoOfferPatch,
  type Blabla2GoOfferRecord,
  type Blabla2GoOfferValues,
} from './blabla2go-types.js';

type OfferRow = Awaited<
  ReturnType<Database['blabla2GoOffer']['findFirstOrThrow']>
>;

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function toDateOnly(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

function fromDateOnly(value: string | null): Date | null {
  return value ? new Date(`${value}T00:00:00.000Z`) : null;
}

function jsonList(value: string[]): Prisma.InputJsonValue {
  return value;
}

function toRecord(row: OfferRow): Blabla2GoOfferRecord {
  return {
    editionLabel: row.editionLabel,
    title: row.title,
    lead: row.lead,
    priceLabel: row.priceLabel,
    priceAmountMinor: row.priceAmountMinor,
    currency: row.currency,
    priceNote: row.priceNote,
    durationLabel: row.durationLabel,
    firstSessionDate: toDateOnly(row.firstSessionDate),
    firstSessionTime: row.firstSessionTime,
    timezoneLabel: row.timezoneLabel,
    scheduleSummary: row.scheduleSummary,
    enrollUrl: row.enrollUrl,
    enrollLabel: row.enrollLabel,
    sourceUrl: row.sourceUrl,
    audienceQuestions: stringList(row.audienceQuestions),
    testimonials: stringList(row.testimonials),
    tagline: row.tagline,
    whatItIs: stringList(row.whatItIs),
    howItWorks: stringList(row.howItWorks),
    commitments: stringList(row.commitments),
    ifYouMissLive: stringList(row.ifYouMissLive),
    aboutSara: stringList(row.aboutSara),
    closing: row.closing,
    notAssumed: stringList(row.notAssumed),
    commercialNote: row.commercialNote,
    pending: stringList(row.pending),
    updatedByUserId: row.updatedByUserId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toCreateData(
  values: Blabla2GoOfferValues,
): Prisma.Blabla2GoOfferCreateInput {
  return {
    id: BLABLA2GO_OFFER_ID,
    editionLabel: values.editionLabel,
    title: values.title,
    lead: values.lead,
    priceLabel: values.priceLabel,
    priceAmountMinor: values.priceAmountMinor,
    currency: values.currency,
    priceNote: values.priceNote,
    durationLabel: values.durationLabel,
    firstSessionDate: fromDateOnly(values.firstSessionDate),
    firstSessionTime: values.firstSessionTime,
    timezoneLabel: values.timezoneLabel,
    scheduleSummary: values.scheduleSummary,
    enrollUrl: values.enrollUrl,
    enrollLabel: values.enrollLabel,
    sourceUrl: values.sourceUrl,
    audienceQuestions: jsonList(values.audienceQuestions),
    testimonials: jsonList(values.testimonials),
    whatItIs: jsonList(values.whatItIs),
    howItWorks: jsonList(values.howItWorks),
    commitments: jsonList(values.commitments),
    ifYouMissLive: jsonList(values.ifYouMissLive),
    aboutSara: jsonList(values.aboutSara),
    notAssumed: jsonList(values.notAssumed),
    pending: jsonList(values.pending),
    tagline: values.tagline,
    closing: values.closing,
    commercialNote: values.commercialNote,
  };
}

function toUpdateData(
  patch: Blabla2GoOfferPatch,
  actorUserId: string | null,
): Prisma.Blabla2GoOfferUpdateInput {
  const data: Prisma.Blabla2GoOfferUpdateInput = {};
  if (actorUserId) {
    data.updatedBy = { connect: { id: actorUserId } };
  }
  if (patch.editionLabel !== undefined) data.editionLabel = patch.editionLabel;
  if (patch.title !== undefined) data.title = patch.title;
  if (patch.lead !== undefined) data.lead = patch.lead;
  if (patch.priceLabel !== undefined) data.priceLabel = patch.priceLabel;
  if (patch.priceAmountMinor !== undefined) {
    data.priceAmountMinor = patch.priceAmountMinor;
  }
  if (patch.currency !== undefined) data.currency = patch.currency;
  if (patch.priceNote !== undefined) data.priceNote = patch.priceNote;
  if (patch.durationLabel !== undefined) data.durationLabel = patch.durationLabel;
  if (patch.firstSessionDate !== undefined) {
    data.firstSessionDate = fromDateOnly(patch.firstSessionDate);
  }
  if (patch.firstSessionTime !== undefined) {
    data.firstSessionTime = patch.firstSessionTime;
  }
  if (patch.timezoneLabel !== undefined) data.timezoneLabel = patch.timezoneLabel;
  if (patch.scheduleSummary !== undefined) {
    data.scheduleSummary = patch.scheduleSummary;
  }
  if (patch.enrollUrl !== undefined) data.enrollUrl = patch.enrollUrl;
  if (patch.enrollLabel !== undefined) data.enrollLabel = patch.enrollLabel;
  if (patch.sourceUrl !== undefined) data.sourceUrl = patch.sourceUrl;
  if (patch.audienceQuestions !== undefined) {
    data.audienceQuestions = jsonList(patch.audienceQuestions);
  }
  if (patch.testimonials !== undefined) {
    data.testimonials = jsonList(patch.testimonials);
  }
  if (patch.whatItIs !== undefined) data.whatItIs = jsonList(patch.whatItIs);
  if (patch.howItWorks !== undefined) {
    data.howItWorks = jsonList(patch.howItWorks);
  }
  if (patch.commitments !== undefined) {
    data.commitments = jsonList(patch.commitments);
  }
  if (patch.ifYouMissLive !== undefined) {
    data.ifYouMissLive = jsonList(patch.ifYouMissLive);
  }
  if (patch.aboutSara !== undefined) data.aboutSara = jsonList(patch.aboutSara);
  if (patch.notAssumed !== undefined) {
    data.notAssumed = jsonList(patch.notAssumed);
  }
  if (patch.pending !== undefined) data.pending = jsonList(patch.pending);
  if (patch.tagline !== undefined) data.tagline = patch.tagline;
  if (patch.closing !== undefined) data.closing = patch.closing;
  if (patch.commercialNote !== undefined) {
    data.commercialNote = patch.commercialNote;
  }
  return data;
}

export function createPrismaBlabla2GoOfferStore(
  database: Database,
): Blabla2GoOfferStore {
  return {
    async get() {
      const row = await database.blabla2GoOffer.findUnique({
        where: { id: BLABLA2GO_OFFER_ID },
      });
      return row ? toRecord(row) : null;
    },

    async getOrCreate(defaults: Blabla2GoOfferValues) {
      const row = await database.blabla2GoOffer.upsert({
        where: { id: BLABLA2GO_OFFER_ID },
        create: toCreateData(defaults),
        update: {},
      });
      return toRecord(row);
    },

    async update(patch, actorUserId) {
      const existing = await database.blabla2GoOffer.findUnique({
        where: { id: BLABLA2GO_OFFER_ID },
        select: { id: true },
      });
      if (!existing) return null;
      const row = await database.blabla2GoOffer.update({
        where: { id: BLABLA2GO_OFFER_ID },
        data: toUpdateData(patch, actorUserId),
      });
      return toRecord(row);
    },
  };
}

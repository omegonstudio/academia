import type { Blabla2GoOfferStore } from './blabla2go-store.js';
import type {
  Blabla2GoOfferRecord,
  Blabla2GoOfferValues,
} from './blabla2go-types.js';

function clone(row: Blabla2GoOfferRecord): Blabla2GoOfferRecord {
  return {
    ...row,
    audienceQuestions: [...row.audienceQuestions],
    testimonials: [...row.testimonials],
    whatItIs: [...row.whatItIs],
    howItWorks: [...row.howItWorks],
    commitments: [...row.commitments],
    ifYouMissLive: [...row.ifYouMissLive],
    aboutSara: [...row.aboutSara],
    notAssumed: [...row.notAssumed],
    pending: [...row.pending],
  };
}

export function createInMemoryBlabla2GoOfferStore(): Blabla2GoOfferStore & {
  clear(): void;
} {
  let row: Blabla2GoOfferRecord | null = null;

  function insert(defaults: Blabla2GoOfferValues): Blabla2GoOfferRecord {
    const now = new Date();
    row = clone({
      ...defaults,
      updatedByUserId: null,
      createdAt: now,
      updatedAt: now,
    });
    return row;
  }

  return {
    clear() {
      row = null;
    },
    async get() {
      return row ? clone(row) : null;
    },
    async getOrCreate(defaults) {
      return clone(row ?? insert(defaults));
    },
    async update(patch, actorUserId) {
      if (!row) return null;
      const next: Blabla2GoOfferRecord = clone({
        ...row,
        ...patch,
        updatedByUserId: actorUserId,
        updatedAt: new Date(),
      });
      row = next;
      return clone(next);
    },
  };
}

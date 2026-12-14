import { blabla2goDefaultOffer } from './blabla2go-defaults.js';
import type { Blabla2GoOfferStore } from './blabla2go-store.js';
import type {
  Blabla2GoOfferPatch,
  Blabla2GoOfferRecord,
} from './blabla2go-types.js';

export interface Blabla2GoService {
  /** Singleton row; creates it from the published defaults when missing. */
  getOrCreateDefaults(): Promise<Blabla2GoOfferRecord>;
  /** Partial update; records the acting user. */
  update(
    patch: Blabla2GoOfferPatch,
    actorUserId: string,
  ): Promise<Blabla2GoOfferRecord>;
}

export function createBlabla2GoService(
  store: Blabla2GoOfferStore,
): Blabla2GoService {
  async function getOrCreateDefaults(): Promise<Blabla2GoOfferRecord> {
    return (await store.get()) ?? store.getOrCreate(blabla2goDefaultOffer());
  }

  return {
    getOrCreateDefaults,

    async update(patch, actorUserId) {
      await getOrCreateDefaults();
      const updated = await store.update(patch, actorUserId);
      // The row was just ensured; null would mean it vanished mid-request.
      if (!updated) return getOrCreateDefaults();
      return updated;
    },
  };
}

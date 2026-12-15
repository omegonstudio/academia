import type {
  Blabla2GoOfferPatch,
  Blabla2GoOfferRecord,
  Blabla2GoOfferValues,
} from './blabla2go-types.js';

export interface Blabla2GoOfferStore {
  /** The singleton row, or null before the first access on an empty DB. */
  get(): Promise<Blabla2GoOfferRecord | null>;
  /**
   * Idempotent: inserts `defaults` only when the singleton is missing and
   * always returns the persisted row (safe under concurrent first reads).
   */
  getOrCreate(defaults: Blabla2GoOfferValues): Promise<Blabla2GoOfferRecord>;
  /** Applies the patch to the existing singleton; null when it is missing. */
  update(
    patch: Blabla2GoOfferPatch,
    actorUserId: string | null,
  ): Promise<Blabla2GoOfferRecord | null>;
}

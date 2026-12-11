import type {
  MembershipPlanCreateData,
  MembershipPlanPatch,
  MembershipPlanRecord,
} from './membership-types.js';

export interface MembershipPlanStore {
  /** All plans (active + inactive), ordered by sortOrder then createdAt. */
  list(): Promise<MembershipPlanRecord[]>;
  findById(id: string): Promise<MembershipPlanRecord | null>;
  findByCode(code: string): Promise<MembershipPlanRecord | null>;
  /**
   * Throws MembershipConflictError when `code` already exists.
   * When `isRecommended` is true, clears the flag on every other plan
   * atomically (at most one recommended plan).
   */
  create(data: MembershipPlanCreateData): Promise<MembershipPlanRecord>;
  /**
   * Returns null when the plan does not exist. Same recommended exclusivity
   * as `create`.
   */
  update(
    id: string,
    patch: MembershipPlanPatch,
  ): Promise<MembershipPlanRecord | null>;
  /**
   * Assigns sortOrder = index for each id (caller guarantees a full
   * permutation). Returns the list in the new order.
   */
  reorder(orderedIds: string[]): Promise<MembershipPlanRecord[]>;
}

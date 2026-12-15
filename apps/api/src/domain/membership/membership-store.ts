import type {
  MembershipPlanCreateData,
  MembershipSubscriptionCreateData,
  MembershipSubscriptionPatch,
  MembershipSubscriptionRecord,
  MembershipPlanPatch,
  MembershipPlanRecord,
  MembershipPlanRevisionRecord,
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
   * Also appends the initial revision (S11-MEM-06) in the same transaction;
   * `actorUserId` is null for system seeding.
   */
  create(
    data: MembershipPlanCreateData,
    actorUserId?: string | null,
  ): Promise<MembershipPlanRecord>;
  /**
   * Returns null when the plan does not exist. Same recommended exclusivity
   * as `create`. When the patch materially changes price/copy
   * (`isMaterialPlanChange`) a revision with the NEW snapshot is appended in
   * the same transaction; flag-only edits (active/recommended) are not logged.
   */
  update(
    id: string,
    patch: MembershipPlanPatch,
    actorUserId?: string | null,
  ): Promise<MembershipPlanRecord | null>;
  /** Append-only audit of one plan, newest first. */
  listRevisions(planId: string): Promise<MembershipPlanRevisionRecord[]>;
  /**
   * Assigns sortOrder = index for each id (caller guarantees a full
   * permutation). Returns the list in the new order.
   */
  reorder(orderedIds: string[]): Promise<MembershipPlanRecord[]>;
}

/** Student subscriptions (S11-MEM-05). */
export interface MembershipSubscriptionStore {
  findSubscriptionById(id: string): Promise<MembershipSubscriptionRecord | null>;
  /**
   * The student's single non-terminal subscription
   * (PENDING_PAYMENT | ACTIVE | PAST_DUE | PAUSED), if any.
   */
  findOpenSubscriptionByStudent(
    studentId: string,
  ): Promise<MembershipSubscriptionRecord | null>;
  /** Newest first. */
  listSubscriptionsByStudent(
    studentId: string,
  ): Promise<MembershipSubscriptionRecord[]>;
  /**
   * ACTIVE / PAST_DUE subscriptions whose `currentPeriodEnd <= now`
   * (commercial lapse candidates, MEM-05b). PENDING_PAYMENT, PAUSED and
   * terminal rows never qualify. Oldest period end first.
   */
  listSubscriptionsDueForLapse(
    now: Date,
  ): Promise<MembershipSubscriptionRecord[]>;
  /**
   * Throws MembershipConflictError when the student already has another
   * non-terminal subscription (mirrors the partial unique index).
   */
  createSubscription(
    data: MembershipSubscriptionCreateData,
  ): Promise<MembershipSubscriptionRecord>;
  updateSubscription(
    id: string,
    patch: MembershipSubscriptionPatch,
  ): Promise<MembershipSubscriptionRecord | null>;
}

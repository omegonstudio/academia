import {
  MEMBERSHIP_AMOUNT_MAX_DIGITS,
  MEMBERSHIP_BILLING_PERIODS,
  MEMBERSHIP_HIGHLIGHTS_MAX_ITEMS,
  MEMBERSHIP_HIGHLIGHT_MAX_LENGTH,
  MEMBERSHIP_PLAN_CODE_PATTERN,
  MEMBERSHIP_PLAN_NAME_MAX_LENGTH,
  isFinanceCurrency,
  type FinanceCurrency,
  type MembershipBillingPeriod,
} from '@academia/shared';
import {
  MembershipConflictError,
  MembershipNotFoundError,
  MembershipValidationError,
} from './membership-errors.js';
import { DEFAULT_MEMBERSHIP_PLANS } from './membership-defaults.js';
import type { MembershipPlanStore } from './membership-store.js';
import type {
  CreateMembershipPlanInput,
  MembershipPlanCreateData,
  MembershipPlanPatch,
  MembershipPlanRecord,
  MembershipPlanRevisionRecord,
  UpdateMembershipPlanInput,
} from './membership-types.js';

const MAX_AMOUNT_MINOR = 10n ** BigInt(MEMBERSHIP_AMOUNT_MAX_DIGITS) - 1n;

function assertAmount(label: string, value: bigint): void {
  if (typeof value !== 'bigint') {
    throw new MembershipValidationError(`${label} must be an integer.`);
  }
  if (value <= 0n) {
    throw new MembershipValidationError(`${label} must be greater than zero.`);
  }
  if (value > MAX_AMOUNT_MINOR) {
    throw new MembershipValidationError(`${label} is too large.`);
  }
}

function normalizeHighlights(raw: string[] | undefined): string[] {
  const list = (raw ?? []).map((item) => item.trim());
  if (list.length > MEMBERSHIP_HIGHLIGHTS_MAX_ITEMS) {
    throw new MembershipValidationError(
      `At most ${MEMBERSHIP_HIGHLIGHTS_MAX_ITEMS} highlights are allowed.`,
    );
  }
  for (const item of list) {
    if (item.length === 0 || item.length > MEMBERSHIP_HIGHLIGHT_MAX_LENGTH) {
      throw new MembershipValidationError(
        `Each highlight must be 1-${MEMBERSHIP_HIGHLIGHT_MAX_LENGTH} characters.`,
      );
    }
  }
  return list;
}

/**
 * Cross-field invariants shared by create and update, so an edit can never
 * produce a state the catalog could not have been created in.
 */
function assertPlanInvariants(
  plan: Omit<MembershipPlanCreateData, 'code' | 'sortOrder'>,
): void {
  if (plan.name.length === 0 || plan.name.length > MEMBERSHIP_PLAN_NAME_MAX_LENGTH) {
    throw new MembershipValidationError(
      `name must be 1-${MEMBERSHIP_PLAN_NAME_MAX_LENGTH} characters.`,
    );
  }
  if (!(MEMBERSHIP_BILLING_PERIODS as readonly string[]).includes(plan.billingPeriod)) {
    throw new MembershipValidationError('billingPeriod is invalid.');
  }
  if (!isFinanceCurrency(plan.currency)) {
    throw new MembershipValidationError('currency is invalid.');
  }
  assertAmount('amountMinor', plan.amountMinor);

  if (plan.monthlyEquivalentMinor !== null) {
    assertAmount('monthlyEquivalentMinor', plan.monthlyEquivalentMinor);
    if (plan.billingPeriod === 'MONTH') {
      throw new MembershipValidationError(
        'Monthly plans cannot define a monthly equivalent.',
      );
    }
    if (plan.monthlyEquivalentMinor > plan.amountMinor) {
      throw new MembershipValidationError(
        'monthlyEquivalentMinor cannot exceed amountMinor.',
      );
    }
  }

  if (plan.savingsPercent !== null) {
    if (
      !Number.isInteger(plan.savingsPercent) ||
      plan.savingsPercent < 0 ||
      plan.savingsPercent > 100
    ) {
      throw new MembershipValidationError(
        'savingsPercent must be an integer between 0 and 100.',
      );
    }
    if (plan.billingPeriod === 'MONTH') {
      throw new MembershipValidationError(
        'Monthly plans cannot define savings.',
      );
    }
  }

  if (plan.isRecommended && !plan.isActive) {
    throw new MembershipValidationError(
      'An inactive plan cannot be recommended.',
    );
  }
}

export interface MembershipService {
  listAll(): Promise<MembershipPlanRecord[]>;
  listActiveCatalog(): Promise<MembershipPlanRecord[]>;
  getById(id: string): Promise<MembershipPlanRecord>;
  /** `actorUserId` is recorded on the initial history revision (MEM-06). */
  create(
    input: CreateMembershipPlanInput,
    actorUserId?: string | null,
  ): Promise<MembershipPlanRecord>;
  /**
   * Edits the live plan only; existing subscriptions keep their frozen
   * fields. Price/copy changes append a history revision (MEM-06).
   */
  update(
    id: string,
    input: UpdateMembershipPlanInput,
    actorUserId?: string | null,
  ): Promise<MembershipPlanRecord>;
  /** Append-only catalog history of one plan, newest first. */
  listHistory(id: string): Promise<MembershipPlanRevisionRecord[]>;
  activate(id: string): Promise<MembershipPlanRecord>;
  deactivate(id: string): Promise<MembershipPlanRecord>;
  reorder(orderedIds: string[]): Promise<MembershipPlanRecord[]>;
}

/**
 * Seeds the default Nivel Plata plans (#65). Idempotent: only creates codes
 * that are missing, so admin edits are never overwritten by a restart.
 * Returns the number of plans created.
 */
export async function ensureDefaultPlans(
  store: MembershipPlanStore,
): Promise<number> {
  let created = 0;
  for (const plan of DEFAULT_MEMBERSHIP_PLANS) {
    if (await store.findByCode(plan.code)) continue;
    const data: MembershipPlanCreateData = {
      code: plan.code,
      name: plan.name,
      billingPeriod: plan.billingPeriod,
      amountMinor: plan.amountMinor,
      currency: plan.currency ?? 'EUR',
      monthlyEquivalentMinor: plan.monthlyEquivalentMinor ?? null,
      savingsPercent: plan.savingsPercent ?? null,
      highlights: [...(plan.highlights ?? [])],
      isRecommended: plan.isRecommended ?? false,
      sortOrder: plan.sortOrder,
      isActive: true,
    };
    try {
      await store.create(data);
      created += 1;
    } catch (error) {
      // A concurrent bootstrap created it first.
      if (!(error instanceof MembershipConflictError)) throw error;
    }
  }
  return created;
}

/**
 * Authorization is enforced at the HTTP layer; this service validates input
 * and invariants. Defaults are ensured lazily (once per process) so the first
 * read of a fresh database returns the seeded catalog.
 */
export function createMembershipService(
  store: MembershipPlanStore,
): MembershipService {
  let ensured: Promise<void> | null = null;

  function ensureDefaults(): Promise<void> {
    if (!ensured) {
      ensured = ensureDefaultPlans(store).then(
        () => undefined,
        (error: unknown) => {
          ensured = null;
          throw error;
        },
      );
    }
    return ensured;
  }

  async function requirePlan(id: string): Promise<MembershipPlanRecord> {
    const plan = await store.findById(id);
    if (!plan) throw new MembershipNotFoundError('Membership plan not found.');
    return plan;
  }

  function toFields(plan: MembershipPlanRecord) {
    return {
      name: plan.name,
      billingPeriod: plan.billingPeriod as MembershipBillingPeriod,
      amountMinor: plan.amountMinor,
      currency: plan.currency as FinanceCurrency,
      monthlyEquivalentMinor: plan.monthlyEquivalentMinor,
      savingsPercent: plan.savingsPercent,
      highlights: plan.highlights,
      isRecommended: plan.isRecommended,
      isActive: plan.isActive,
    };
  }

  return {
    async listAll() {
      await ensureDefaults();
      return store.list();
    },

    async listActiveCatalog() {
      await ensureDefaults();
      return (await store.list()).filter((plan) => plan.isActive);
    },

    async getById(id) {
      await ensureDefaults();
      return requirePlan(id);
    },

    async create(input, actorUserId = null) {
      await ensureDefaults();
      const code = input.code.trim();
      if (!MEMBERSHIP_PLAN_CODE_PATTERN.test(code)) {
        throw new MembershipValidationError(
          'code must be lowercase letters, digits, "-" or "_" (2-32 chars).',
        );
      }
      const existing = await store.list();
      const data: MembershipPlanCreateData = {
        code,
        name: input.name.trim(),
        billingPeriod: input.billingPeriod,
        amountMinor: input.amountMinor,
        currency: input.currency ?? 'EUR',
        monthlyEquivalentMinor: input.monthlyEquivalentMinor ?? null,
        savingsPercent: input.savingsPercent ?? null,
        highlights: normalizeHighlights(input.highlights),
        isRecommended: input.isRecommended ?? false,
        sortOrder:
          existing.reduce((max, plan) => Math.max(max, plan.sortOrder), -1) + 1,
        isActive: input.isActive ?? true,
      };
      assertPlanInvariants(data);
      return store.create(data, actorUserId);
    },

    async update(id, input, actorUserId = null) {
      await ensureDefaults();
      const current = await requirePlan(id);
      const next = {
        ...toFields(current),
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.amountMinor !== undefined
          ? { amountMinor: input.amountMinor }
          : {}),
        ...(input.currency !== undefined ? { currency: input.currency } : {}),
        ...(input.monthlyEquivalentMinor !== undefined
          ? { monthlyEquivalentMinor: input.monthlyEquivalentMinor }
          : {}),
        ...(input.savingsPercent !== undefined
          ? { savingsPercent: input.savingsPercent }
          : {}),
        ...(input.highlights !== undefined
          ? { highlights: normalizeHighlights(input.highlights) }
          : {}),
        ...(input.isRecommended !== undefined
          ? { isRecommended: input.isRecommended }
          : {}),
      };
      assertPlanInvariants(next);

      const patch: MembershipPlanPatch = {
        name: next.name,
        amountMinor: next.amountMinor,
        currency: next.currency,
        monthlyEquivalentMinor: next.monthlyEquivalentMinor,
        savingsPercent: next.savingsPercent,
        highlights: next.highlights,
        isRecommended: next.isRecommended,
      };
      const updated = await store.update(id, patch, actorUserId);
      if (!updated) throw new MembershipNotFoundError('Membership plan not found.');
      return updated;
    },

    async listHistory(id) {
      await ensureDefaults();
      await requirePlan(id);
      return store.listRevisions(id);
    },

    async activate(id) {
      await ensureDefaults();
      const current = await requirePlan(id);
      if (current.isActive) return current;
      const updated = await store.update(id, { isActive: true });
      if (!updated) throw new MembershipNotFoundError('Membership plan not found.');
      return updated;
    },

    async deactivate(id) {
      await ensureDefaults();
      const current = await requirePlan(id);
      if (!current.isActive) return current;
      const all = await store.list();
      const otherActive = all.filter((plan) => plan.isActive && plan.id !== id);
      if (otherActive.length === 0) {
        throw new MembershipConflictError(
          'At least one membership plan must stay active.',
        );
      }
      // A deactivated plan can no longer be the recommended one.
      const updated = await store.update(id, {
        isActive: false,
        isRecommended: false,
      });
      if (!updated) throw new MembershipNotFoundError('Membership plan not found.');
      return updated;
    },

    async reorder(orderedIds) {
      await ensureDefaults();
      const all = await store.list();
      const known = new Set(all.map((plan) => plan.id));
      const unique = new Set(orderedIds);
      if (
        unique.size !== orderedIds.length ||
        orderedIds.length !== known.size ||
        orderedIds.some((id) => !known.has(id))
      ) {
        throw new MembershipValidationError(
          'orderedIds must list every membership plan exactly once.',
        );
      }
      return store.reorder(orderedIds);
    },
  };
}

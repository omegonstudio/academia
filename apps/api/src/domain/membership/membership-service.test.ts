import { describe, expect, it } from 'vitest';
import { createInMemoryMembershipStore } from './in-memory-membership-store.js';
import {
  MembershipConflictError,
  MembershipNotFoundError,
  MembershipValidationError,
} from './membership-errors.js';
import {
  createMembershipService,
  ensureDefaultPlans,
} from './membership-service.js';

function setup() {
  const store = createInMemoryMembershipStore();
  const service = createMembershipService(store);
  return { store, service };
}

describe('ensureDefaultPlans', () => {
  it('seeds monthly, quarterly and annual with the Nivel Plata prices', async () => {
    const { store } = setup();
    expect(await ensureDefaultPlans(store)).toBe(3);

    const plans = await store.list();
    expect(plans.map((p) => p.code)).toEqual(['monthly', 'quarterly', 'annual']);

    const [monthly, quarterly, annual] = plans;
    expect(monthly).toMatchObject({
      amountMinor: 3100n,
      currency: 'EUR',
      billingPeriod: 'MONTH',
      monthlyEquivalentMinor: null,
      savingsPercent: null,
      isRecommended: false,
    });
    expect(quarterly).toMatchObject({
      amountMinor: 5115n,
      billingPeriod: 'QUARTER',
      monthlyEquivalentMinor: 1705n,
      savingsPercent: 45,
    });
    expect(annual).toMatchObject({
      amountMinor: 18600n,
      billingPeriod: 'YEAR',
      monthlyEquivalentMinor: 1550n,
      savingsPercent: 50,
      isRecommended: true,
    });
    expect(annual!.highlights.length).toBeGreaterThan(0);
  });

  it('is idempotent and never overwrites admin edits', async () => {
    const { store, service } = setup();
    await ensureDefaultPlans(store);
    const monthly = (await store.findByCode('monthly'))!;
    await service.update(monthly.id, { amountMinor: 3500n });

    expect(await ensureDefaultPlans(store)).toBe(0);
    expect(await store.list()).toHaveLength(3);
    expect((await store.findByCode('monthly'))!.amountMinor).toBe(3500n);
  });

  it('is lazily applied by the service on first read', async () => {
    const { service } = setup();
    const catalog = await service.listActiveCatalog();
    expect(catalog.map((p) => p.code)).toEqual(['monthly', 'quarterly', 'annual']);
  });
});

describe('MembershipService', () => {
  it('update changes price/name/flags without touching immutable fields', async () => {
    const { service } = setup();
    const [monthly] = await service.listAll();

    const updated = await service.update(monthly!.id, {
      name: '  Mensual Plus ',
      amountMinor: 3300n,
      highlights: ['Uno', '  Dos '],
    });

    expect(updated.name).toBe('Mensual Plus');
    expect(updated.amountMinor).toBe(3300n);
    expect(updated.highlights).toEqual(['Uno', 'Dos']);
    expect(updated.code).toBe('monthly');
    expect(updated.billingPeriod).toBe('MONTH');
  });

  it('rejects states the catalog could not be created in', async () => {
    const { service } = setup();
    const [monthly, quarterly] = await service.listAll();

    await expect(
      service.update(monthly!.id, { amountMinor: 0n }),
    ).rejects.toBeInstanceOf(MembershipValidationError);
    await expect(
      service.update(monthly!.id, { savingsPercent: 10 }),
    ).rejects.toBeInstanceOf(MembershipValidationError);
    await expect(
      service.update(monthly!.id, { monthlyEquivalentMinor: 1000n }),
    ).rejects.toBeInstanceOf(MembershipValidationError);
    await expect(
      service.update(quarterly!.id, { monthlyEquivalentMinor: 999999n }),
    ).rejects.toBeInstanceOf(MembershipValidationError);
    await expect(
      service.update(quarterly!.id, { savingsPercent: 101 }),
    ).rejects.toBeInstanceOf(MembershipValidationError);
    await expect(
      service.update(quarterly!.id, { name: '   ' }),
    ).rejects.toBeInstanceOf(MembershipValidationError);
    await expect(
      service.update('missing', { name: 'x' }),
    ).rejects.toBeInstanceOf(MembershipNotFoundError);

    // Failed updates leave the plan untouched.
    expect((await service.getById(monthly!.id)).amountMinor).toBe(3100n);
  });

  it('keeps at most one recommended plan', async () => {
    const { service } = setup();
    const [monthly] = await service.listAll();
    await service.update(monthly!.id, { isRecommended: true });

    const recommended = (await service.listAll()).filter((p) => p.isRecommended);
    expect(recommended.map((p) => p.code)).toEqual(['monthly']);
  });

  it('deactivate hides from catalog, clears recommended and is idempotent', async () => {
    const { service } = setup();
    const annual = (await service.listAll()).find((p) => p.code === 'annual')!;

    const off = await service.deactivate(annual.id);
    expect(off.isActive).toBe(false);
    expect(off.isRecommended).toBe(false);
    expect((await service.deactivate(annual.id)).isActive).toBe(false);
    expect((await service.listActiveCatalog()).map((p) => p.code)).toEqual([
      'monthly',
      'quarterly',
    ]);
    await expect(
      service.update(annual.id, { isRecommended: true }),
    ).rejects.toBeInstanceOf(MembershipValidationError);

    expect((await service.activate(annual.id)).isActive).toBe(true);
    expect((await service.listActiveCatalog()).map((p) => p.code)).toContain(
      'annual',
    );
  });

  it('refuses to deactivate the last active plan', async () => {
    const { service } = setup();
    const plans = await service.listAll();
    await service.deactivate(plans[0]!.id);
    await service.deactivate(plans[1]!.id);
    await expect(service.deactivate(plans[2]!.id)).rejects.toBeInstanceOf(
      MembershipConflictError,
    );
  });

  it('creates plans with unique codes appended to the end', async () => {
    const { service } = setup();
    const created = await service.create({
      code: 'semester',
      name: 'Semestral',
      billingPeriod: 'QUARTER',
      amountMinor: 9000n,
    });
    expect(created.currency).toBe('EUR');
    expect(created.sortOrder).toBe(3);
    await expect(
      service.create({
        code: 'semester',
        name: 'Otra',
        billingPeriod: 'QUARTER',
        amountMinor: 1000n,
      }),
    ).rejects.toBeInstanceOf(MembershipConflictError);
    await expect(
      service.create({
        code: 'Bad Code',
        name: 'x',
        billingPeriod: 'MONTH',
        amountMinor: 1000n,
      }),
    ).rejects.toBeInstanceOf(MembershipValidationError);
    await expect(
      service.create({
        code: 'inactive-rec',
        name: 'x',
        billingPeriod: 'MONTH',
        amountMinor: 1000n,
        isActive: false,
        isRecommended: true,
      }),
    ).rejects.toBeInstanceOf(MembershipValidationError);
  });

  it('reorder requires a full permutation and updates sortOrder', async () => {
    const { service } = setup();
    const plans = await service.listAll();
    const ids = plans.map((p) => p.id);

    const reordered = await service.reorder([ids[2]!, ids[0]!, ids[1]!]);
    expect(reordered.map((p) => p.code)).toEqual(['annual', 'monthly', 'quarterly']);
    expect(reordered.map((p) => p.sortOrder)).toEqual([0, 1, 2]);

    await expect(service.reorder([ids[0]!])).rejects.toBeInstanceOf(
      MembershipValidationError,
    );
    await expect(
      service.reorder([ids[0]!, ids[0]!, ids[1]!]),
    ).rejects.toBeInstanceOf(MembershipValidationError);
    await expect(
      service.reorder([ids[0]!, ids[1]!, 'unknown']),
    ).rejects.toBeInstanceOf(MembershipValidationError);
  });
});

describe('Plan revision history (S11-MEM-06)', () => {
  const ACTOR = '11111111-1111-4111-8111-111111111111';

  it('seeds one initial revision per default plan (no actor)', async () => {
    const { service } = setup();
    const monthly = (await service.listAll()).find((p) => p.code === 'monthly')!;

    const history = await service.listHistory(monthly.id);
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      planId: monthly.id,
      name: monthly.name,
      amountMinor: 3100n,
      currency: 'EUR',
      billingPeriod: 'MONTH',
      changedByUserId: null,
    });
  });

  it('records the creating actor on a new plan', async () => {
    const { service } = setup();
    const plan = await service.create(
      {
        code: 'semestral',
        name: 'Semestral',
        billingPeriod: 'QUARTER',
        amountMinor: 9000n,
      },
      ACTOR,
    );
    const history = await service.listHistory(plan.id);
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      amountMinor: 9000n,
      changedByUserId: ACTOR,
    });
  });

  it('appends the NEW snapshot on price/copy changes, newest first', async () => {
    const { service } = setup();
    const monthly = (await service.listAll()).find((p) => p.code === 'monthly')!;

    await service.update(monthly.id, { amountMinor: 3300n }, ACTOR);
    await service.update(
      monthly.id,
      { name: 'Mensual Plus', highlights: ['Uno'] },
      ACTOR,
    );

    const history = await service.listHistory(monthly.id);
    expect(history.map((r) => r.amountMinor)).toEqual([3300n, 3300n, 3100n]);
    expect(history[0]).toMatchObject({
      name: 'Mensual Plus',
      highlights: ['Uno'],
      changedByUserId: ACTOR,
    });
    expect(history[1]).toMatchObject({ amountMinor: 3300n });
    expect(history[2]).toMatchObject({ amountMinor: 3100n, changedByUserId: null });
  });

  it('does not log no-op, flag-only, activation or reorder edits', async () => {
    const { service } = setup();
    const all = await service.listAll();
    const monthly = all.find((p) => p.code === 'monthly')!;

    await service.update(monthly.id, { amountMinor: monthly.amountMinor }, ACTOR);
    await service.update(monthly.id, { isRecommended: true }, ACTOR);
    await service.deactivate(monthly.id);
    await service.activate(monthly.id);
    await service.reorder(all.map((p) => p.id).reverse());

    expect(await service.listHistory(monthly.id)).toHaveLength(1);
  });

  it('failed updates do not append history', async () => {
    const { service } = setup();
    const monthly = (await service.listAll()).find((p) => p.code === 'monthly')!;
    await expect(
      service.update(monthly.id, { amountMinor: 0n }, ACTOR),
    ).rejects.toBeInstanceOf(MembershipValidationError);
    expect(await service.listHistory(monthly.id)).toHaveLength(1);
  });

  it('is scoped per plan and 404s for unknown plans', async () => {
    const { service } = setup();
    const [monthly, quarterly] = await service.listAll();
    await service.update(monthly!.id, { amountMinor: 3300n }, ACTOR);

    expect(await service.listHistory(monthly!.id)).toHaveLength(2);
    expect(await service.listHistory(quarterly!.id)).toHaveLength(1);
    await expect(service.listHistory('missing')).rejects.toBeInstanceOf(
      MembershipNotFoundError,
    );
  });
});

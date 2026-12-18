import { describe, expect, it } from 'vitest';
import { createInMemoryPrivateClassStore } from './in-memory-private-class-store.js';
import {
  computeAvailableSlots,
  confirmPrivateBookingForCharge,
} from './private-class-service.js';
import type { TeacherAvailabilityWindowRecord } from './private-class-types.js';

describe('computeAvailableSlots', () => {
  it('returns free slots inside weekly windows and skips busy intervals', () => {
    const monday = new Date('2026-12-21T00:00:00.000Z'); // Monday
    const windows: TeacherAvailabilityWindowRecord[] = [
      {
        id: 'w1',
        teacherId: 't1',
        dayOfWeek: 1,
        startMinute: 10 * 60,
        endMinute: 12 * 60,
        timezone: 'UTC',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const from = new Date('2026-12-21T00:00:00.000Z');
    const to = new Date('2026-12-22T00:00:00.000Z');
    const busyStart = new Date(monday.getTime() + 10 * 60 * 60 * 1000);
    const busyEnd = new Date(monday.getTime() + 11 * 60 * 60 * 1000);

    const slots = computeAvailableSlots({
      windows,
      durationMinutes: 60,
      from,
      to,
      busy: [{ startAt: busyStart, endAt: busyEnd }],
    });

    expect(slots.map((s) => s.startsAt)).toEqual([
      '2026-12-21T11:00:00.000Z',
    ]);
  });
});

describe('confirmPrivateBookingForCharge', () => {
  it('confirms PENDING_PAYMENT booking idempotently by chargeId', async () => {
    const store = createInMemoryPrivateClassStore();
    const scaffold = await store.createBookingScaffold({
      studentId: '11111111-1111-4111-8111-111111111111',
      offerId: '22222222-2222-4222-8222-222222222222',
      teacherId: '33333333-3333-4333-8333-333333333333',
      courseId: '44444444-4444-4444-8444-444444444444',
      courseName: 'Clase 60',
      startsAt: new Date('2026-12-28T10:00:00.000Z'),
      endsAt: new Date('2026-12-28T11:00:00.000Z'),
      createdByUserId: '55555555-5555-4555-8555-555555555555',
    });

    const first = await confirmPrivateBookingForCharge(
      store,
      scaffold.chargeId,
    );
    const second = await confirmPrivateBookingForCharge(
      store,
      scaffold.chargeId,
    );

    expect(first?.status).toBe('CONFIRMED');
    expect(second?.status).toBe('CONFIRMED');
    expect(second?.id).toBe(first?.id);
  });
});

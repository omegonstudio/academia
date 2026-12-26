import { describe, expect, it } from 'vitest';
import { createInMemoryPrivateClassStore } from './in-memory-private-class-store.js';
import {
  computeAvailableSlots,
  confirmPrivateBookingForCharge,
} from './private-class-service.js';
import type { TeacherAvailabilityWindowRecord } from './private-class-types.js';

function nextUtcMonday(): Date {
  const monday = new Date();
  monday.setUTCHours(0, 0, 0, 0);
  monday.setUTCDate(monday.getUTCDate() + 7);
  while (monday.getUTCDay() !== 1) {
    monday.setUTCDate(monday.getUTCDate() + 1);
  }
  return monday;
}

describe('computeAvailableSlots', () => {
  it('returns free slots inside weekly windows and skips busy intervals', () => {
    const monday = nextUtcMonday();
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
    const from = new Date(monday);
    const to = new Date(monday.getTime() + 24 * 60 * 60 * 1000);
    const busyStart = new Date(monday.getTime() + 10 * 60 * 60 * 1000);
    const busyEnd = new Date(monday.getTime() + 11 * 60 * 60 * 1000);
    const expectedStart = new Date(
      monday.getTime() + 11 * 60 * 60 * 1000,
    ).toISOString();

    const slots = computeAvailableSlots({
      windows,
      durationMinutes: 60,
      from,
      to,
      busy: [{ startAt: busyStart, endAt: busyEnd }],
    });

    expect(slots.map((s) => s.startsAt)).toEqual([expectedStart]);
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
      startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000),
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

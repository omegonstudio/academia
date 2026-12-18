import { describe, expect, it } from 'vitest';
import type { TeacherRecord } from '../teachers/teacher-service.js';
import {
  buildStudentTeacherCatalog,
  isStudentSelectableTeacher,
} from './student-teacher-catalog.js';

function teacher(
  partial: Partial<TeacherRecord> & Pick<TeacherRecord, 'id' | 'levels'>,
): TeacherRecord {
  const now = new Date('2026-01-01T00:00:00.000Z');
  return {
    userId: `user-${partial.id}`,
    email: `${partial.id}@test.com`,
    firstName: partial.firstName ?? 'A',
    lastName: partial.lastName ?? 'Teacher',
    availability: partial.availability ?? 'AVAILABLE',
    academyPercentageOverride: null,
    avatarStorageKey: null,
    isActive: partial.isActive ?? true,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

describe('student teacher catalog (AMP-05)', () => {
  it('filters inactive, unavailable and incompatible levels', () => {
    const rows = [
      teacher({ id: 'ok', levels: ['A1', 'B1'], lastName: 'Beta' }),
      teacher({
        id: 'off',
        levels: ['A1'],
        isActive: false,
      }),
      teacher({
        id: 'busy',
        levels: ['A1'],
        availability: 'UNAVAILABLE',
      }),
      teacher({ id: 'high', levels: ['C1'] }),
      teacher({
        id: 'limited',
        levels: ['A1'],
        availability: 'LIMITED',
        lastName: 'Alpha',
      }),
    ];

    expect(isStudentSelectableTeacher(rows[0]!, 'A1')).toBe(true);
    expect(isStudentSelectableTeacher(rows[1]!, 'A1')).toBe(false);
    expect(isStudentSelectableTeacher(rows[2]!, 'A1')).toBe(false);
    expect(isStudentSelectableTeacher(rows[3]!, 'A1')).toBe(false);

    const catalog = buildStudentTeacherCatalog({
      teachers: rows,
      studentLevel: 'A1',
      selectedTeacherId: 'ok',
    });
    expect(catalog.selectedTeacherId).toBe('ok');
    expect(catalog.teachers.map((row) => row.id)).toEqual(['limited', 'ok']);
    expect(catalog.teachers[0]).not.toHaveProperty('email');
  });
});

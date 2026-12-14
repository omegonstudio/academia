import { describe, expect, it } from 'vitest';
import { MAX_GROUP_AUXILIARY_TEACHERS } from '@academia/shared';
import { createInMemoryGroupStore } from './in-memory-group-store.js';
import {
  assignGroupAuxiliaryTeacher,
  assignGroupTeacher,
  GroupValidationError,
  listGroupAuxiliaryTeachers,
  unassignGroupAuxiliaryTeacher,
} from './group-service.js';

describe('group auxiliary teachers (AMP-01)', () => {
  function setup() {
    const store = createInMemoryGroupStore();
    store.seedCourse({ id: 'course-1', isActive: true });
    store.seedTeacher({ id: 'principal', isActive: true });
    store.seedTeacher({ id: 'aux-1', isActive: true });
    store.seedTeacher({ id: 'aux-2', isActive: true });
    return store;
  }

  it('adds, lists and removes auxiliaries', async () => {
    const store = setup();
    const group = await store.create({
      courseId: 'course-1',
      name: 'Grupo A',
      isActive: true,
    });
    await assignGroupTeacher(store, group.id, { teacherId: 'principal' });

    const aux = await assignGroupAuxiliaryTeacher(store, group.id, {
      teacherId: 'aux-1',
    });
    expect(aux.teacherId).toBe('aux-1');
    expect(await listGroupAuxiliaryTeachers(store, group.id)).toHaveLength(1);
    expect(await store.teacherHasGroupAccess(group.id, 'aux-1')).toBe(true);
    expect(await store.teacherHasGroupAccess(group.id, 'principal')).toBe(true);
    expect(await store.teacherHasGroupAccess(group.id, 'aux-2')).toBe(false);

    await unassignGroupAuxiliaryTeacher(store, group.id, 'aux-1');
    expect(await listGroupAuxiliaryTeachers(store, group.id)).toHaveLength(0);
  });

  it('rejects principal as auxiliary and enforces max cap', async () => {
    const store = setup();
    const group = await store.create({
      courseId: 'course-1',
      name: 'Grupo A',
      isActive: true,
    });
    await assignGroupTeacher(store, group.id, { teacherId: 'principal' });

    await expect(
      assignGroupAuxiliaryTeacher(store, group.id, {
        teacherId: 'principal',
      }),
    ).rejects.toBeInstanceOf(GroupValidationError);

    for (let i = 0; i < MAX_GROUP_AUXILIARY_TEACHERS; i += 1) {
      const id = `aux-cap-${i}`;
      store.seedTeacher({ id, isActive: true });
      await assignGroupAuxiliaryTeacher(store, group.id, { teacherId: id });
    }
    await expect(
      assignGroupAuxiliaryTeacher(store, group.id, { teacherId: 'aux-1' }),
    ).rejects.toMatchObject({
      message: expect.stringMatching(/at most/),
    });
  });

  it('promotes auxiliary to principal by dropping auxiliary row', async () => {
    const store = setup();
    const group = await store.create({
      courseId: 'course-1',
      name: 'Grupo A',
      isActive: true,
    });
    await assignGroupTeacher(store, group.id, { teacherId: 'principal' });
    await assignGroupAuxiliaryTeacher(store, group.id, { teacherId: 'aux-1' });

    await assignGroupTeacher(store, group.id, { teacherId: 'aux-1' });
    expect(await listGroupAuxiliaryTeachers(store, group.id)).toHaveLength(0);
    const updated = await store.findById(group.id);
    expect(updated?.teacherId).toBe('aux-1');
  });
});

/**
 * Prisma `where` fragment: teacher is principal OR auxiliary on the group
 * (AMP-01 operational ownership). Finance still uses Group.teacherId alone.
 */
export function groupTeacherAccessWhere(teacherId: string): {
  OR: Array<
    | { teacherId: string }
    | { auxiliaryTeachers: { some: { teacherId: string } } }
  >;
} {
  return {
    OR: [
      { teacherId },
      { auxiliaryTeachers: { some: { teacherId } } },
    ],
  };
}

/** In-memory / DTO helper: principal or listed auxiliary. */
export function teacherAccessesGroup(
  principalTeacherId: string | null,
  auxiliaryTeacherIds: readonly string[],
  teacherId: string,
): boolean {
  return (
    principalTeacherId === teacherId ||
    auxiliaryTeacherIds.includes(teacherId)
  );
}

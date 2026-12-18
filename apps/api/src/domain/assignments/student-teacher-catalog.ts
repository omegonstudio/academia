import type {
  StudentLevel,
  StudentOwnTeacherResponse,
  StudentTeacherCatalogEntry,
  StudentTeacherCatalogResponse,
  Teacher,
  TeacherAssignment,
} from '@academia/shared';
import { teacherLevelsIncludeStudent } from '@academia/shared';
import type { TeacherRecord } from '../teachers/teacher-service.js';

/** Teachers students may pick: active and not UNAVAILABLE (AMP-05). */
export function isStudentSelectableTeacher(
  teacher: Pick<TeacherRecord | Teacher, 'isActive' | 'availability' | 'levels'>,
  studentLevel: StudentLevel,
): boolean {
  if (!teacher.isActive) return false;
  if (teacher.availability === 'UNAVAILABLE') return false;
  return teacherLevelsIncludeStudent(teacher.levels, studentLevel);
}

export function toStudentTeacherCatalogEntry(
  teacher: Pick<
    TeacherRecord | Teacher,
    'id' | 'firstName' | 'lastName' | 'levels' | 'availability'
  > & { avatarUrl?: string | null },
): StudentTeacherCatalogEntry {
  return {
    id: teacher.id,
    firstName: teacher.firstName,
    lastName: teacher.lastName,
    levels: [...teacher.levels],
    availability: teacher.availability,
    avatarUrl: teacher.avatarUrl ?? null,
  };
}

export function buildStudentTeacherCatalog(input: {
  teachers: ReadonlyArray<
    TeacherRecord & { avatarUrl?: string | null }
  >;
  studentLevel: StudentLevel;
  selectedTeacherId: string | null;
}): StudentTeacherCatalogResponse {
  const teachers = input.teachers
    .filter((teacher) =>
      isStudentSelectableTeacher(teacher, input.studentLevel),
    )
    .map(toStudentTeacherCatalogEntry)
    .sort((a, b) =>
      a.lastName === b.lastName
        ? a.firstName.localeCompare(b.firstName)
        : a.lastName.localeCompare(b.lastName),
    );

  return {
    teachers,
    selectedTeacherId: input.selectedTeacherId,
  };
}

export function buildStudentOwnTeacherResponse(input: {
  assignment: TeacherAssignment | null;
  teacher: TeacherRecord | null;
}): StudentOwnTeacherResponse {
  return {
    assignment: input.assignment,
    teacher: input.teacher
      ? toStudentTeacherCatalogEntry(input.teacher)
      : null,
  };
}

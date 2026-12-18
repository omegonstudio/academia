import {
  assignTeacherRequestSchema,
  type StudentOwnTeacherResponse,
  type StudentTeacherCatalogResponse,
  type TeacherAssignmentResponse,
} from '@academia/shared';
import { Router } from 'express';
import {
  AssignmentNotFoundError,
  AssignmentValidationError,
  assignTeacherToStudent,
  getStudentTeacherAssignment,
  type TeacherAssignmentStore,
} from '../../domain/assignments/assignment-service.js';
import {
  buildStudentOwnTeacherResponse,
  buildStudentTeacherCatalog,
  isStudentSelectableTeacher,
} from '../../domain/assignments/student-teacher-catalog.js';
import type { NotificationAudienceResolver } from '../../domain/notifications/notification-audience.js';
import { notifyTeacherAssigned } from '../../domain/notifications/notification-hooks.js';
import type { NotificationPublisher } from '../../domain/notifications/notification-types.js';
import type { StudentStore } from '../../domain/students/student-service.js';
import { resolveTeacherAvatarUrl } from '../../domain/teachers/teacher-avatar-service.js';
import type { TeacherStore } from '../../domain/teachers/teacher-service.js';
import type { ObjectStoragePort } from '../../storage/object-storage.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../errors.js';
import {
  authenticate,
  type AuthenticateOptions,
} from '../middleware/authenticate.js';

export interface StudentTeacherCatalogDependencies {
  authenticate: AuthenticateOptions;
  students: StudentStore;
  teachers: TeacherStore;
  assignments: TeacherAssignmentStore;
  notifications?: NotificationPublisher;
  audience?: NotificationAudienceResolver;
  objectStorage?: ObjectStoragePort;
}

/**
 * Private student teacher picker (AMP-05).
 * Session STUDENT only; gated by accessScope middleware (FULL required).
 */
export function createStudentTeacherCatalogRouter({
  authenticate: authOptions,
  students,
  teachers,
  assignments,
  notifications,
  audience,
  objectStorage,
}: StudentTeacherCatalogDependencies): Router {
  const router = Router();

  router.get(
    '/students/me/teachers',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError();
          }
          const student = await students.findByUserId(user.id);
          if (!student) {
            throw new NotFoundError('Student profile not found.');
          }

          const [allTeachers, current] = await Promise.all([
            teachers.list(),
            assignments.findByStudentId(student.id),
          ]);

          const withAvatars = await Promise.all(
            allTeachers.map(async (teacher) => ({
              ...teacher,
              avatarUrl: await resolveTeacherAvatarUrl(
                objectStorage,
                teacher.avatarStorageKey,
              ),
            })),
          );

          const body: StudentTeacherCatalogResponse = buildStudentTeacherCatalog(
            {
              teachers: withAvatars,
              studentLevel: student.level,
              selectedTeacherId: current?.teacherId ?? null,
            },
          );
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.get(
    '/students/me/teacher',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError();
          }
          const student = await students.findByUserId(user.id);
          if (!student) {
            throw new NotFoundError('Student profile not found.');
          }

          let assignment = null;
          try {
            assignment = await getStudentTeacherAssignment(
              assignments,
              student.id,
            );
          } catch (error) {
            if (!(error instanceof AssignmentNotFoundError)) throw error;
          }

          const teacher = assignment
            ? await teachers.findById(assignment.teacherId)
            : null;

          const body: StudentOwnTeacherResponse = buildStudentOwnTeacherResponse(
            {
              assignment,
              teacher,
            },
          );
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/students/me/teacher',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          const user = req.user!;
          if (user.role !== 'STUDENT') {
            throw new ForbiddenError();
          }
          const student = await students.findByUserId(user.id);
          if (!student) {
            throw new NotFoundError('Student profile not found.');
          }

          const parsed = assignTeacherRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError('A valid teacherId is required.');
          }

          const teacher = await teachers.findById(parsed.data.teacherId);
          if (!teacher || !teacher.isActive) {
            throw new NotFoundError('Teacher not found.');
          }
          if (
            !isStudentSelectableTeacher(teacher, student.level)
          ) {
            throw new BadRequestError(
              'Teacher is not available for your level.',
            );
          }

          const assignment = await assignTeacherToStudent(
            assignments,
            student.id,
            parsed.data,
            { id: user.id, role: 'STUDENT' },
          );

          if (notifications && audience) {
            const [studentAudience, teacherAudience] = await Promise.all([
              audience.studentById(assignment.studentId),
              audience.teacherById(assignment.teacherId),
            ]);
            if (studentAudience && teacherAudience) {
              await notifyTeacherAssigned(notifications, {
                student: {
                  userId: studentAudience.userId,
                  email: studentAudience.email,
                  name: studentAudience.displayName,
                },
                teacher: {
                  userId: teacherAudience.userId,
                  email: teacherAudience.email,
                  name: teacherAudience.displayName,
                },
              });
            }
          }

          const body: TeacherAssignmentResponse = { assignment };
          res.status(200).json(body);
        } catch (error) {
          if (error instanceof AssignmentValidationError) {
            if (error.message === 'Student not found.') {
              next(new NotFoundError(error.message));
              return;
            }
            if (error.message === 'Teacher not found.') {
              next(new NotFoundError(error.message));
              return;
            }
            next(new BadRequestError(error.message));
            return;
          }
          next(error);
        }
      })();
    },
  );

  return router;
}

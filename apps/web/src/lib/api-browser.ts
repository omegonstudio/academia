/**
 * Browser-side API helpers (same-origin `/api/*` + cookie session).
 * Server Components should keep using `lib/api.ts` + `API_INTERNAL_URL`.
 */

import {
  assignGroupAuxiliaryTeacherRequestSchema,
  assignGroupTeacherRequestSchema,
  createPrivateClassBookingRequestSchema,
  createTeacherAvatarUploadRequestSchema,
  createTeacherAvailabilityWindowRequestSchema,
  createTeacherPrivateOfferRequestSchema,
  privateClassBookingResponseSchema,
  privateClassSlotListResponseSchema,
  studentOwnTeacherResponseSchema,
  studentTeacherCatalogResponseSchema,
  teacherAvatarUploadResponseSchema,
  teacherAvailabilityWindowListResponseSchema,
  teacherPrivateOfferListResponseSchema,
  teacherPrivateOfferResponseSchema,
  updateTeacherPrivateOfferRequestSchema,
  assignTeacherRequestSchema,
  attendanceListResponseSchema,
  attendanceResponseSchema,
  chargeListResponseSchema,
  chargeResponseSchema,
  blabla2goOfferResponseSchema,
  createMembershipPlanRequestSchema,
  membershipCatalogResponseSchema,
  publicBlabla2goOfferResponseSchema,
  updateBlabla2goOfferRequestSchema,
  membershipCheckoutResponseSchema,
  paymentSubmissionListResponseSchema,
  paymentSubmissionResponseSchema,
  receiptUploadResponseSchema,
  studentMembershipResponseSchema,
  membershipPlanHistoryResponseSchema,
  membershipPlanListResponseSchema,
  membershipPlanResponseSchema,
  reorderMembershipPlansRequestSchema,
  updateMembershipPlanRequestSchema,
  classNoteListResponseSchema,
  classNoteResponseSchema,
  classSessionCalendarResponseSchema,
  classSessionListResponseSchema,
  classSessionResponseSchema,
  courseListResponseSchema,
  courseResponseSchema,
  createAttendanceRequestSchema,
  createChargeRequestSchema,
  createClassNoteRequestSchema,
  createClassSessionRequestSchema,
  createOnlineCourseModuleRequestSchema,
  createOnlineCourseRequestSchema,
  createOnlineLessonAssetRequestSchema,
  createOnlineLessonAssetUploadRequestSchema,
  createOnlineLessonRequestSchema,
  emailTemplateListResponseSchema,
  emailTemplateResponseSchema,
  googleMeetStatusResponseSchema,
  zoomStatusResponseSchema,
  createCourseRequestSchema,
  createGroupRequestSchema,
  createMaterialRequestSchema,
  createMaterialUploadRequestSchema,
  createPaymentRequestSchema,
  createRefundRequestSchema,
  createStudentRequestSchema,
  createStudentApplicationRequestSchema,
  createStudentApplicationResponseSchema,
  approveStudentApplicationRequestSchema,
  rejectStudentApplicationRequestSchema,
  studentApplicationListResponseSchema,
  studentApplicationResponseSchema,
  accountInvitationResendRequestSchema,
  accountInvitationResendResponseSchema,
  emailNotificationsStatusResponseSchema,
  createTeacherRequestSchema,
  createTeacherSettlementRequestSchema,
  enrollStudentRequestSchema,
  enrollmentListResponseSchema,
  enrollmentResponseSchema,
  financeSettingsResponseSchema,
  generateClassSessionsRequestSchema,
  generateClassSessionsResponseSchema,
  groupListResponseSchema,
  groupResponseSchema,
  groupAuxiliaryTeacherListResponseSchema,
  groupAuxiliaryTeacherResponseSchema,
  groupTeacherResponseSchema,
  managePermissionRequestSchema,
  markTeacherSettlementPaidRequestSchema,
  materialDownloadResponseSchema,
  materialListResponseSchema,
  materialResponseSchema,
  materialUploadResponseSchema,
  grantOnlineCourseAccessRequestSchema,
  onlineCourseAccessSchema,
  onlineCourseListResponseSchema,
  onlineCourseModuleSchema,
  onlineCourseResponseSchema,
  onlineLessonAssetDownloadResponseSchema,
  onlineLessonAssetSchema,
  onlineLessonAssetUploadResponseSchema,
  onlineLessonProgressSchema,
  onlineLessonSchema,
  onlineQuizAdminSchema,
  onlineQuizAttemptResultSchema,
  onlineQuizPublicSchema,
  upsertOnlineQuizRequestSchema,
  adminPaymentSubmissionListResponseSchema,
  adminPaymentSubmissionResponseSchema,
  paymentListResponseSchema,
  paymentResponseSchema,
  paymentSubmissionEventListResponseSchema,
  permissionListResponseSchema,
  receiptDownloadResponseSchema,
  approvePaymentSubmissionRequestSchema,
  reviewPaymentSubmissionRequestSchema,
  permissionMutationResponseSchema,
  administrativeListResponseSchema,
  administrativeResponseSchema,
  createAdministrativeRequestSchema,
  updateAdministrativeRequestSchema,
  publicOnlineCourseListResponseSchema,
  publicOnlineCourseResponseSchema,
  refundResponseSchema,
  reorderOnlineCourseModulesRequestSchema,
  reorderOnlineLessonsRequestSchema,
  revenueAllocationListResponseSchema,
  scheduleOptionListResponseSchema,
  passwordChangeRequestSchema,
  passwordChangeResponseSchema,
  sessionResponseSchema,
  updateTimezoneRequestSchema,
  studentListResponseSchema,
  studentOnlineCourseOutlineSchema,
  studentOnlineLessonDetailSchema,
  studentResponseSchema,
  studentAttendanceListResponseSchema,
  studentFinanceCheckoutResponseSchema,
  studentFinanceResponseSchema,
  submitOnlineQuizRequestSchema,
  teacherAttendanceListResponseSchema,
  teacherAssignmentResponseSchema,
  teacherHubStudentListResponseSchema,
  teacherListResponseSchema,
  teacherResponseSchema,
  teacherSettlementListResponseSchema,
  teacherSettlementResponseSchema,
  updateAttendanceRequestSchema,
  updateClassNoteRequestSchema,
  updateClassSessionRequestSchema,
  updateEmailTemplateRequestSchema,
  updateCourseRequestSchema,
  updateFinanceSettingsRequestSchema,
  updateGroupRequestSchema,
  updateMaterialRequestSchema,
  updateOnlineCourseModuleRequestSchema,
  updateOnlineCourseRequestSchema,
  updateOnlineLessonRequestSchema,
  updateOnlineLessonProgressRequestSchema,
  updateStudentRequestSchema,
  updateTeacherRequestSchema,
  type AcademyPercentage,
  type AdminPaymentSubmission,
  type AdminPaymentSubmissionListQuery,
  type AllocationListQuery,
  type Attendance,
  type Charge,
  type PaymentSubmissionEvent,
  type ReceiptDownloadResponse,
  type ApprovePaymentSubmissionRequest,
  type ReviewPaymentSubmissionRequest,
  type ChargeListQuery,
  type CivilDate,
  type ClassNote,
  type ClassSession,
  type ClassSessionCalendarEvent,
  type Course,
  type CourseServiceType,
  type CourseType,
  type CreateAttendanceRequest,
  type CreateChargeRequest,
  type CreateClassNoteRequest,
  type CreateClassSessionRequest,
  type CreateOnlineCourseModuleRequest,
  type CreateOnlineCourseRequest,
  type CreateOnlineLessonAssetRequest,
  type CreateOnlineLessonAssetUploadRequest,
  type CreateOnlineLessonRequest,
  type EmailTemplate,
  type EmailTemplateListResponse,
  type GoogleMeetStatusResponse,
  type CreateCourseRequest,
  type CreateGroupRequest,
  type CreateMaterialLinkRequest,
  type CreateMaterialUploadRequest,
  type CreatePaymentRequest,
  type CreateStudentRequest,
  type CreateStudentApplicationRequest,
  type ApproveStudentApplicationRequest,
  type RejectStudentApplicationRequest,
  type StudentApplication,
  type StudentApplicationStatus,
  type EmailNotificationsStatusResponse,
  type CreateTeacherRequest,
  type CreateTeacherSettlementRequest,
  type Enrollment,
  type FinanceSettings,
  type GenerateClassSessionsRequest,
  type GenerateClassSessionsResponse,
  type Group,
  type GroupAuxiliaryTeacher,
  type GroupTeacherResponse,
  type StudentOwnTeacherResponse,
  type StudentTeacherCatalogResponse,
  type TeacherAssignment,
  type ManagePermissionRequest,
  type Material,
  type MaterialDownloadResponse,
  type MaterialUploadResponse,
  type OnlineCourse,
  type OnlineCourseAccess,
  type OnlineCourseAccessMode,
  type OnlineCourseModule,
  type OnlineCourseStatus,
  type OnlineLesson,
  type OnlineLessonAsset,
  type OnlineLessonAssetDownloadResponse,
  type OnlineLessonAssetUploadResponse,
  type OnlineLessonProgress,
  type OnlineQuizAdmin,
  type OnlineQuizAttemptResult,
  type OnlineQuizPublic,
  type UpsertOnlineQuizRequest,
  type PasswordChangeRequest,
  type SessionResponse,
  type UpdateTimezoneRequest,
  type Payment,
  type PaymentListQuery,
  type PermissionRef,
  type Administrative,
  type CreateAdministrativeRequest,
  type UpdateAdministrativeRequest,
  type PublicOnlineCourse,
  type PublicOnlineCourseListResponse,
  type Refund,
  type RevenueAllocation,
  type ScheduleOption,
  type SessionUser,
  type SettlementListQuery,
  type Student,
  type StudentAttendanceItem,
  type StudentFinanceCheckoutResponse,
  type MembershipCheckoutResponse,
  type PaymentSubmission,
  type CreatePaymentSubmissionRequest as CreateMembershipSubmissionRequest,
  type StudentMembershipResponse,
  type StudentFinanceResponse,
  type StudentOnlineCourseOutline,
  type StudentOnlineLessonDetail,
  type SubmitOnlineQuizRequest,
  type Teacher,
  type TeacherAttendanceItem,
  type TeacherAvailabilityWindow,
  type TeacherHubStudent,
  type TeacherPrivateOffer,
  type PrivateClassBooking,
  type PrivateClassSlot,
  type TeacherSettlement,
  type UpdateAttendanceRequest,
  type UpdateClassNoteRequest,
  type UpdateClassSessionRequest,
  type UpdateEmailTemplateRequest,
  type UpdateCourseRequest,
  type UpdateGroupRequest,
  type UpdateMaterialRequest,
  type UpdateOnlineCourseModuleRequest,
  type UpdateOnlineCourseRequest,
  type UpdateOnlineLessonProgressRequest,
  type Blabla2goOffer,
  type CreateMembershipPlanRequest,
  type MembershipCatalogResponse,
  type MembershipPlan,
  type MembershipPlanRevision,
  type PublicBlabla2goOffer,
  type UpdateBlabla2goOfferRequest,
  type UpdateMembershipPlanRequest,
  type UpdateOnlineLessonRequest,
  type UpdateStudentRequest,
  type UpdateTeacherRequest,
} from '@academia/shared';
import { z } from 'zod';
import {
  materialMutationErrorMessage,
  materialsListPath,
  materialStoragePutErrorMessage,
  type MaterialsScope,
} from './materials';
import { identityMutationErrorMessage } from './stage1-identity';

export type BrowserApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

async function browserFetch(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  return fetch(`/api${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });
}

function genericError(status: number, fallback: string): string {
  if (status === 401) return 'Tu sesión expiró. Volvé a iniciar sesión.';
  if (status === 403) return 'No tenés permiso para esta acción.';
  if (status === 404) return 'No encontramos ese recurso.';
  if (status === 409) {
    return 'Hay un conflicto con el estado actual (duplicado o transición inválida).';
  }
  if (status === 400) return 'Revisá los datos e intentá de nuevo.';
  return fallback;
}

function classSessionWriteError(status: number, fallback: string): string {
  if (status === 409) {
    return 'Esa clase se solapa con otra del mismo profesor.';
  }
  return genericError(status, fallback);
}

export async function listStudentsBrowser(): Promise<
  BrowserApiResult<Student[]>
> {
  try {
    const response = await browserFetch('/students');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar los estudiantes.',
        ),
      };
    }
    const parsed = studentListResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.students };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getStudentBrowser(
  id: string,
): Promise<BrowserApiResult<Student>> {
  try {
    const response = await browserFetch(`/students/${id}`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar el estudiante.',
        ),
      };
    }
    const parsed = studentResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.student };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

/** Session student profile — never pass a studentId from the client. */
export async function getStudentMeBrowser(): Promise<BrowserApiResult<Student>> {
  try {
    const response = await browserFetch('/students/me');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          response.status === 404
            ? 'No encontramos tu perfil de estudiante. Contactá a la academia.'
            : genericError(
                response.status,
                'No pudimos cargar tu perfil de estudiante.',
              ),
      };
    }
    const parsed = studentResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.student };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listStudentMeMaterialsBrowser(): Promise<
  BrowserApiResult<Material[]>
> {
  try {
    const response = await browserFetch('/students/me/materials');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar tus materiales.',
        ),
      };
    }
    const parsed = materialListResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.materials };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

/** Session teacher profile — never pass a teacherId from the client. */
export async function getTeacherMeBrowser(): Promise<BrowserApiResult<Teacher>> {
  try {
    const response = await browserFetch('/teachers/me');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          response.status === 404
            ? 'No encontramos tu perfil de profesor. Contactá a la academia.'
            : genericError(
                response.status,
                'No pudimos cargar tu perfil de profesor.',
              ),
      };
    }
    const parsed = teacherResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.teacher };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listTeacherMeStudentsBrowser(): Promise<
  BrowserApiResult<TeacherHubStudent[]>
> {
  try {
    const response = await browserFetch('/teachers/me/students');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar tus alumnos.',
        ),
      };
    }
    const parsed = teacherHubStudentListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.students };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listTeacherMeMaterialsBrowser(): Promise<
  BrowserApiResult<Material[]>
> {
  try {
    const response = await browserFetch('/teachers/me/materials');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar tus materiales.',
        ),
      };
    }
    const parsed = materialListResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.materials };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listTeacherMeAttendanceBrowser(
  from: CivilDate,
  to: CivilDate,
): Promise<BrowserApiResult<TeacherAttendanceItem[]>> {
  try {
    const query = new URLSearchParams({ from, to });
    const response = await browserFetch(
      `/teachers/me/attendance?${query.toString()}`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          response.status === 400
            ? 'El rango de fechas no es válido.'
            : genericError(
                response.status,
                'No pudimos cargar la asistencia.',
              ),
      };
    }
    const parsed = teacherAttendanceListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.attendances };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listStudentMeAttendanceBrowser(
  from: CivilDate,
  to: CivilDate,
): Promise<BrowserApiResult<StudentAttendanceItem[]>> {
  try {
    const query = new URLSearchParams({ from, to });
    const response = await browserFetch(
      `/students/me/attendance?${query.toString()}`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          response.status === 400
            ? 'El rango de fechas no es válido.'
            : genericError(
                response.status,
                'No pudimos cargar tu asistencia.',
              ),
      };
    }
    const parsed = studentAttendanceListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.attendances };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

/** Session student finance portal — never pass a studentId from the client. */
export async function getStudentMeFinanceBrowser(): Promise<
  BrowserApiResult<StudentFinanceResponse>
> {
  try {
    const response = await browserFetch('/students/me/finance');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar tu información financiera.',
        ),
      };
    }
    const parsed = studentFinanceResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

/** Start checkout for an owned OPEN charge — session student only. */
export async function payStudentMeFinanceChargeBrowser(
  chargeId: string,
): Promise<BrowserApiResult<StudentFinanceCheckoutResponse>> {
  try {
    const response = await browserFetch(
      `/students/me/finance/charges/${encodeURIComponent(chargeId)}/pay`,
      { method: 'POST' },
    );
    if (!response.ok) {
      let apiMessage: string | undefined;
      try {
        const body = (await response.json()) as {
          error?: { message?: string };
        };
        apiMessage = body.error?.message;
      } catch {
        /* ignore */
      }
      return {
        ok: false,
        status: response.status,
        message:
          apiMessage ??
          genericError(
            response.status,
            'No pudimos iniciar el pago. Intentá de nuevo.',
          ),
      };
    }
    const parsed = studentFinanceCheckoutResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createStudentBrowser(
  body: CreateStudentRequest,
): Promise<BrowserApiResult<Student>> {
  const validated = createStudentRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch('/students', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos crear el estudiante.',
        ),
      };
    }
    const parsed = studentResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.student };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function submitStudentApplicationPublicBrowser(
  body: CreateStudentApplicationRequest,
): Promise<BrowserApiResult<{ ok: true }>> {
  const validated = createStudentApplicationRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá email, nombre y apellido.',
    };
  }
  try {
    const response = await browserFetch('/public/student-applications', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          response.status === 409
            ? 'Ya hay una solicitud o cuenta con ese email.'
            : 'No pudimos enviar la solicitud.',
        ),
      };
    }
    const parsed = createStudentApplicationResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listStudentApplicationsBrowser(options?: {
  status?: StudentApplicationStatus;
}): Promise<BrowserApiResult<StudentApplication[]>> {
  const query = options?.status
    ? `?status=${encodeURIComponent(options.status)}`
    : '';
  try {
    const response = await browserFetch(`/student-applications${query}`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar las solicitudes.',
        ),
      };
    }
    const parsed = studentApplicationListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.applications };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function approveStudentApplicationBrowser(
  id: string,
  body: ApproveStudentApplicationRequest,
): Promise<BrowserApiResult<{ application: StudentApplication; student: Student }>> {
  const validated = approveStudentApplicationRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Indicá el nivel de colocación.',
    };
  }
  try {
    const response = await browserFetch(
      `/student-applications/${id}/approve`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos aprobar la solicitud.',
        ),
      };
    }
    const json: unknown = await response.json();
    const appParsed = studentApplicationResponseSchema.safeParse({
      application:
        json &&
        typeof json === 'object' &&
        'application' in json
          ? (json as { application: unknown }).application
          : undefined,
    });
    const studentParsed = studentResponseSchema.safeParse({
      student:
        json && typeof json === 'object' && 'student' in json
          ? (json as { student: unknown }).student
          : undefined,
    });
    if (!appParsed.success || !studentParsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return {
      ok: true,
      data: {
        application: appParsed.data.application,
        student: studentParsed.data.student,
      },
    };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function rejectStudentApplicationBrowser(
  id: string,
  body: RejectStudentApplicationRequest = {},
): Promise<BrowserApiResult<StudentApplication>> {
  const validated = rejectStudentApplicationRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá las notas de rechazo.',
    };
  }
  try {
    const response = await browserFetch(
      `/student-applications/${id}/reject`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos rechazar la solicitud.',
        ),
      };
    }
    const parsed = studentApplicationResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.application };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function resendAccountInvitationBrowser(
  userId: string,
): Promise<BrowserApiResult<{ ok: true }>> {
  const validated = accountInvitationResendRequestSchema.safeParse({ userId });
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Usuario inválido.',
    };
  }
  try {
    const response = await browserFetch('/auth/invitations/resend', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos reenviar la invitación.',
        ),
      };
    }
    const parsed = accountInvitationResendResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getEmailNotificationsStatusBrowser(): Promise<
  BrowserApiResult<EmailNotificationsStatusResponse>
> {
  try {
    const response = await browserFetch('/notifications/email-status');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos consultar el estado de email.',
        ),
      };
    }
    const parsed = emailNotificationsStatusResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateStudentBrowser(
  id: string,
  body: UpdateStudentRequest,
): Promise<BrowserApiResult<Student>> {
  const validated = updateStudentRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(`/students/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos actualizar el estudiante.',
        ),
      };
    }
    const parsed = studentResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.student };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function deactivateStudentBrowser(
  id: string,
): Promise<BrowserApiResult<Student>> {
  try {
    const response = await browserFetch(`/students/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos desactivar el estudiante.',
        ),
      };
    }
    const parsed = studentResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.student };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

async function purgeErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  if (response.status === 401) return 'Tu sesión expiró. Volvé a iniciar sesión.';
  if (response.status === 403) return 'No tenés permiso para esta acción.';
  if (response.status === 404) return 'No encontramos ese recurso.';
  try {
    const body = (await response.json()) as {
      error?: { message?: string };
    };
    if (body.error?.message) return body.error.message;
  } catch {
    // Use fallback when the error envelope is missing.
  }
  return fallback;
}

export async function purgeStudentBrowser(
  id: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(`/students/${id}/permanent`, {
      method: 'DELETE',
    });
    if (response.status === 204) return { ok: true, data: null };
    return {
      ok: false,
      status: response.status,
      message: await purgeErrorMessage(
        response,
        'No pudimos borrar el estudiante.',
      ),
    };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getStudentTeacherBrowser(
  studentId: string,
): Promise<BrowserApiResult<TeacherAssignment | null>> {
  try {
    const response = await browserFetch(`/students/${studentId}/teacher`);
    if (response.status === 404) {
      return { ok: true, data: null };
    }
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar el profesor asignado.',
        ),
      };
    }
    const parsed = teacherAssignmentResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.assignment };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listTeachersBrowser(): Promise<
  BrowserApiResult<Teacher[]>
> {
  try {
    const response = await browserFetch('/teachers');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar los profesores.',
        ),
      };
    }
    const parsed = teacherListResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.teachers };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getTeacherBrowser(
  id: string,
): Promise<BrowserApiResult<Teacher>> {
  try {
    const response = await browserFetch(`/teachers/${id}`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar el profesor.',
        ),
      };
    }
    const parsed = teacherResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.teacher };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createTeacherBrowser(
  body: CreateTeacherRequest,
): Promise<BrowserApiResult<Teacher>> {
  const validated = createTeacherRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch('/teachers', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos crear el profesor.',
        ),
      };
    }
    const parsed = teacherResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.teacher };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateTeacherBrowser(
  id: string,
  body: UpdateTeacherRequest,
): Promise<BrowserApiResult<Teacher>> {
  const validated = updateTeacherRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(`/teachers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos actualizar el profesor.',
        ),
      };
    }
    const parsed = teacherResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.teacher };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function deactivateTeacherBrowser(
  id: string,
): Promise<BrowserApiResult<Teacher>> {
  try {
    const response = await browserFetch(`/teachers/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos desactivar el profesor.',
        ),
      };
    }
    const parsed = teacherResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.teacher };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function purgeTeacherBrowser(
  id: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(`/teachers/${id}/permanent`, {
      method: 'DELETE',
    });
    if (response.status === 204) return { ok: true, data: null };
    return {
      ok: false,
      status: response.status,
      message: await purgeErrorMessage(
        response,
        'No pudimos borrar el profesor.',
      ),
    };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function assignTeacherBrowser(
  studentId: string,
  teacherId: string,
): Promise<BrowserApiResult<TeacherAssignment>> {
  const validated = assignTeacherRequestSchema.safeParse({ teacherId });
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(`/students/${studentId}/teacher`, {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos asignar el profesor.',
        ),
      };
    }
    const parsed = teacherAssignmentResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.assignment };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function unassignTeacherBrowser(
  studentId: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(`/students/${studentId}/teacher`, {
      method: 'DELETE',
    });
    if (!response.ok && response.status !== 204) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos quitar la asignación.',
        ),
      };
    }
    return { ok: true, data: null };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listCoursesBrowser(): Promise<
  BrowserApiResult<Course[]>
> {
  try {
    const response = await browserFetch('/courses');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar los cursos.',
        ),
      };
    }
    const parsed = courseListResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.courses };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getCourseBrowser(
  id: string,
): Promise<BrowserApiResult<Course>> {
  try {
    const response = await browserFetch(`/courses/${id}`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos cargar el curso.'),
      };
    }
    const parsed = courseResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.course };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createCourseBrowser(
  body: CreateCourseRequest,
): Promise<BrowserApiResult<Course>> {
  const validated = createCourseRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch('/courses', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos crear el curso.'),
      };
    }
    const parsed = courseResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.course };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateCourseBrowser(
  id: string,
  body: UpdateCourseRequest,
): Promise<BrowserApiResult<Course>> {
  const validated = updateCourseRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(`/courses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos actualizar el curso.',
        ),
      };
    }
    const parsed = courseResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.course };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function deactivateCourseBrowser(
  id: string,
): Promise<BrowserApiResult<Course>> {
  try {
    const response = await browserFetch(`/courses/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos desactivar el curso.',
        ),
      };
    }
    const parsed = courseResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.course };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function purgeCourseBrowser(
  id: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(`/courses/${id}/permanent`, {
      method: 'DELETE',
    });
    if (response.status === 204) return { ok: true, data: null };
    return {
      ok: false,
      status: response.status,
      message: await purgeErrorMessage(response, 'No pudimos borrar el curso.'),
    };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listGroupsBrowser(): Promise<BrowserApiResult<Group[]>> {
  try {
    const response = await browserFetch('/groups');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos cargar los grupos.'),
      };
    }
    const parsed = groupListResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.groups };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getGroupBrowser(
  id: string,
): Promise<BrowserApiResult<Group>> {
  try {
    const response = await browserFetch(`/groups/${id}`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos cargar el grupo.'),
      };
    }
    const parsed = groupResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.group };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createGroupBrowser(
  body: CreateGroupRequest,
): Promise<BrowserApiResult<Group>> {
  const validated = createGroupRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch('/groups', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos crear el grupo.'),
      };
    }
    const parsed = groupResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.group };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateGroupBrowser(
  id: string,
  body: UpdateGroupRequest,
): Promise<BrowserApiResult<Group>> {
  const validated = updateGroupRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(`/groups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos actualizar el grupo.',
        ),
      };
    }
    const parsed = groupResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.group };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function deactivateGroupBrowser(
  id: string,
): Promise<BrowserApiResult<Group>> {
  try {
    const response = await browserFetch(`/groups/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos desactivar el grupo.',
        ),
      };
    }
    const parsed = groupResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.group };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function purgeGroupBrowser(
  id: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(`/groups/${id}/permanent`, {
      method: 'DELETE',
    });
    if (response.status === 204) return { ok: true, data: null };
    return {
      ok: false,
      status: response.status,
      message: await purgeErrorMessage(response, 'No pudimos borrar el grupo.'),
    };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getGroupTeacherBrowser(
  groupId: string,
): Promise<BrowserApiResult<GroupTeacherResponse | null>> {
  try {
    const response = await browserFetch(`/groups/${groupId}/teacher`);
    if (response.status === 404) {
      return { ok: true, data: null };
    }
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar el profesor del grupo.',
        ),
      };
    }
    const parsed = groupTeacherResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function assignGroupTeacherBrowser(
  groupId: string,
  teacherId: string,
): Promise<BrowserApiResult<GroupTeacherResponse>> {
  const validated = assignGroupTeacherRequestSchema.safeParse({ teacherId });
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(`/groups/${groupId}/teacher`, {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos asignar el profesor al grupo.',
        ),
      };
    }
    const parsed = groupTeacherResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function unassignGroupTeacherBrowser(
  groupId: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(`/groups/${groupId}/teacher`, {
      method: 'DELETE',
    });
    if (!response.ok && response.status !== 204) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos quitar el profesor del grupo.',
        ),
      };
    }
    return { ok: true, data: null };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listGroupAuxiliariesBrowser(
  groupId: string,
): Promise<BrowserApiResult<GroupAuxiliaryTeacher[]>> {
  try {
    const response = await browserFetch(`/groups/${groupId}/auxiliaries`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar los profesores auxiliares.',
        ),
      };
    }
    const parsed = groupAuxiliaryTeacherListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.auxiliaries };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function assignGroupAuxiliaryBrowser(
  groupId: string,
  teacherId: string,
): Promise<BrowserApiResult<GroupAuxiliaryTeacher>> {
  const validated = assignGroupAuxiliaryTeacherRequestSchema.safeParse({
    teacherId,
  });
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(`/groups/${groupId}/auxiliaries`, {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos agregar el profesor auxiliar.',
        ),
      };
    }
    const parsed = groupAuxiliaryTeacherResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.auxiliary };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function unassignGroupAuxiliaryBrowser(
  groupId: string,
  teacherId: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(
      `/groups/${groupId}/auxiliaries/${teacherId}`,
      { method: 'DELETE' },
    );
    if (!response.ok && response.status !== 204) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos quitar el profesor auxiliar.',
        ),
      };
    }
    return { ok: true, data: null };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listScheduleOptionsBrowser(): Promise<
  BrowserApiResult<ScheduleOption[]>
> {
  try {
    const response = await browserFetch('/schedule-options');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar las franjas horarias.',
        ),
      };
    }
    const parsed = scheduleOptionListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.scheduleOptions };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listGroupEnrollmentsBrowser(
  groupId: string,
): Promise<BrowserApiResult<Enrollment[]>> {
  try {
    const response = await browserFetch(`/groups/${groupId}/students`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar los estudiantes del grupo.',
        ),
      };
    }
    const parsed = enrollmentListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.enrollments };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function enrollStudentInGroupBrowser(
  groupId: string,
  studentId: string,
): Promise<BrowserApiResult<Enrollment>> {
  const validated = enrollStudentRequestSchema.safeParse({ studentId });
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(`/groups/${groupId}/students`, {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      let message = genericError(
        response.status,
        'No pudimos inscribir al estudiante.',
      );
      if (response.status === 400) {
        try {
          const body = (await response.json()) as {
            error?: { message?: string };
          };
          const apiMessage = body.error?.message ?? '';
          if (apiMessage.includes('full') || apiMessage.includes('maximum')) {
            message =
              'El grupo ya tiene 15 estudiantes. Sacá a alguien antes de inscribir otro.';
          } else if (apiMessage.includes('already enrolled')) {
            message = 'Ese estudiante ya está inscrito en este grupo.';
          } else if (apiMessage.includes('inactive')) {
            message = 'El grupo o el estudiante no está activo.';
          }
        } catch {
          /* keep generic */
        }
      }
      return { ok: false, status: response.status, message };
    }
    const parsed = enrollmentResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.enrollment };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function unenrollStudentFromGroupBrowser(
  groupId: string,
  studentId: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(
      `/groups/${groupId}/students/${studentId}`,
      { method: 'DELETE' },
    );
    if (!response.ok && response.status !== 204) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos dar de baja al estudiante del grupo.',
        ),
      };
    }
    return { ok: true, data: null };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listClassSessionsBrowser(
  groupId?: string,
): Promise<BrowserApiResult<ClassSession[]>> {
  try {
    const query = groupId
      ? `?${new URLSearchParams({ groupId }).toString()}`
      : '';
    const response = await browserFetch(`/classes${query}`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar las clases.',
        ),
      };
    }
    const parsed = classSessionListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.classSessions };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getClassSessionBrowser(
  id: string,
): Promise<BrowserApiResult<ClassSession>> {
  try {
    const response = await browserFetch(`/classes/${id}`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos cargar la clase.'),
      };
    }
    const parsed = classSessionResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.classSession };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export type CreateClassSessionBrowserResult =
  | {
      ok: true;
      data: ClassSession;
      /** Class saved but Google Meet was not provisioned — retry via PATCH. */
      meetCreationFailed?: boolean;
      /** Class saved but Zoom was not provisioned — retry via PATCH. */
      zoomCreationFailed?: boolean;
      /** Zoom ok but Google Calendar link event failed. */
      calendarSyncFailed?: boolean;
    }
  | { ok: false; status: number; message: string };

export async function createClassSessionBrowser(
  body: CreateClassSessionRequest,
): Promise<CreateClassSessionBrowserResult> {
  const validated = createClassSessionRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch('/classes', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      let message = classSessionWriteError(
        response.status,
        'No pudimos crear la clase.',
      );
      if (response.status === 400) {
        try {
          const bodyJson = (await response.json()) as {
            error?: { message?: string };
          };
          const apiMessage = bodyJson.error?.message ?? '';
          if (apiMessage.includes('schedule option')) {
            message =
              'El grupo necesita una franja horaria asignada antes de crear clases.';
          } else if (apiMessage.includes('inactive')) {
            message = 'El grupo o el curso no está activo.';
          } else if (apiMessage.includes('Google Meet is not configured')) {
            message =
              'Google Meet no está configurado en el servidor. Pedile a la dirección que complete GOOGLE_MEET_*.';
          } else if (apiMessage.includes('starts in the past')) {
            message =
              'No se puede crear un Meet para una clase en el pasado.';
          } else if (apiMessage.includes('Could not create a Google Meet')) {
            message =
              'No pudimos crear el enlace de Google Meet. Abrí la clase y reintentá el Meet desde el detalle (no crees otra clase).';
          } else if (apiMessage.includes('Zoom is not configured')) {
            message =
              'Zoom no está configurado en el servidor. Pedile a la dirección que complete ZOOM_*.';
          } else if (apiMessage.includes('Could not create a Zoom')) {
            message =
              'No pudimos crear la reunión de Zoom. Abrí la clase y reintentá desde el detalle (no crees otra clase).';
          }
        } catch {
          /* keep mapped message */
        }
      }
      if (response.status === 409) {
        message =
          'Ya existe una clase en ese horario. Abrila desde el listado para reintentar Meet/Zoom o editarla.';
      }
      return { ok: false, status: response.status, message };
    }
    const parsed = classSessionResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return {
      ok: true,
      data: parsed.data.classSession,
      ...(parsed.data.meetCreationFailed
        ? { meetCreationFailed: true }
        : {}),
      ...(parsed.data.zoomCreationFailed
        ? { zoomCreationFailed: true }
        : {}),
      ...(parsed.data.calendarSyncFailed
        ? { calendarSyncFailed: true }
        : {}),
    };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateClassSessionBrowser(
  id: string,
  body: UpdateClassSessionRequest,
): Promise<BrowserApiResult<ClassSession>> {
  const validated = updateClassSessionRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(`/classes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      let message = classSessionWriteError(
        response.status,
        'No pudimos actualizar la clase.',
      );
      if (response.status === 400) {
        try {
          const bodyJson = (await response.json()) as {
            error?: { message?: string };
          };
          const apiMessage = bodyJson.error?.message ?? '';
          if (apiMessage.includes('starts in the past')) {
            message =
              'No se puede crear una reunión automática para una clase en el pasado.';
          } else if (apiMessage.includes('Google Meet is not configured')) {
            message =
              'Google Meet no está configurado en el servidor.';
          } else if (apiMessage.includes('Could not create a Google Meet')) {
            message =
              'No pudimos crear el enlace de Google Meet. Probá de nuevo más tarde.';
          } else if (apiMessage.includes('Zoom is not configured')) {
            message = 'Zoom no está configurado en el servidor.';
          } else if (apiMessage.includes('Could not create a Zoom')) {
            message =
              'No pudimos crear la reunión de Zoom. Probá de nuevo más tarde.';
          } else if (apiMessage.includes('Remove the Zoom')) {
            message =
              'Quitá la reunión de Zoom antes de crear Google Meet.';
          } else if (apiMessage.includes('Remove the Google Meet')) {
            message =
              'Quitá el Google Meet antes de crear una reunión de Zoom.';
          }
        } catch {
          /* keep mapped message */
        }
      }
      return { ok: false, status: response.status, message };
    }
    const parsed = classSessionResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.classSession };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function deactivateClassSessionBrowser(
  id: string,
): Promise<BrowserApiResult<ClassSession>> {
  try {
    const response = await browserFetch(`/classes/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cancelar la clase.',
        ),
      };
    }
    const parsed = classSessionResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.classSession };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function generateClassSessionsBrowser(
  groupId: string,
  body: GenerateClassSessionsRequest,
): Promise<BrowserApiResult<GenerateClassSessionsResponse>> {
  const validated = generateClassSessionsRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá el rango de fechas e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(
      `/groups/${groupId}/classes/generate`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      let message = genericError(
        response.status,
        'No pudimos generar las clases.',
      );
      if (response.status === 400) {
        message =
          'No se pudo generar. Revisá el grupo, el rango de fechas y que el grupo tenga franja horaria asignada.';
      } else if (response.status === 403) {
        message = 'No tenés permiso para generar clases.';
      } else if (response.status === 404) {
        message = 'No encontramos el grupo.';
      } else if (response.status === 409) {
        message = 'Hay un conflicto que impide completar la generación.';
      }
      return { ok: false, status: response.status, message };
    }
    const parsed = generateClassSessionsResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listClassSessionCalendarBrowser(
  from: CivilDate,
  to: CivilDate,
): Promise<
  BrowserApiResult<{
    from: CivilDate;
    to: CivilDate;
    classSessions: ClassSessionCalendarEvent[];
  }>
> {
  try {
    const query = new URLSearchParams({ from, to });
    const response = await browserFetch(
      `/classes/calendar?${query.toString()}`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          response.status === 400
            ? 'El rango de fechas del calendario no es válido.'
            : genericError(
                response.status,
                'No pudimos cargar el calendario.',
              ),
      };
    }
    const parsed = classSessionCalendarResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return {
      ok: true,
      data: {
        from: parsed.data.from,
        to: parsed.data.to,
        classSessions: parsed.data.classSessions,
      },
    };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listClassSessionAttendanceBrowser(
  classSessionId: string,
): Promise<BrowserApiResult<Attendance[]>> {
  try {
    const response = await browserFetch(
      `/classes/${classSessionId}/attendance`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar la asistencia.',
        ),
      };
    }
    const parsed = attendanceListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.attendances };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createClassSessionAttendanceBrowser(
  classSessionId: string,
  body: CreateAttendanceRequest,
): Promise<BrowserApiResult<Attendance>> {
  const validated = createAttendanceRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(
      `/classes/${classSessionId}/attendance`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos registrar la asistencia.',
        ),
      };
    }
    const parsed = attendanceResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.attendance };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateClassSessionAttendanceBrowser(
  classSessionId: string,
  studentId: string,
  body: UpdateAttendanceRequest,
): Promise<BrowserApiResult<Attendance>> {
  const validated = updateAttendanceRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(
      `/classes/${classSessionId}/attendance/${studentId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos actualizar la asistencia.',
        ),
      };
    }
    const parsed = attendanceResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.attendance };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listClassSessionNotesBrowser(
  classSessionId: string,
): Promise<BrowserApiResult<ClassNote[]>> {
  try {
    const response = await browserFetch(`/classes/${classSessionId}/notes`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos cargar las notas.'),
      };
    }
    const parsed = classNoteListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.notes };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createClassSessionNoteBrowser(
  classSessionId: string,
  body: CreateClassNoteRequest,
): Promise<BrowserApiResult<ClassNote>> {
  const validated = createClassNoteRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá el contenido de la nota (1–4000 caracteres).',
    };
  }
  try {
    const response = await browserFetch(`/classes/${classSessionId}/notes`, {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos crear la nota.'),
      };
    }
    const parsed = classNoteResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.note };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateClassSessionNoteBrowser(
  classSessionId: string,
  noteId: string,
  body: UpdateClassNoteRequest,
): Promise<BrowserApiResult<ClassNote>> {
  const validated = updateClassNoteRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá el contenido de la nota (1–4000 caracteres).',
    };
  }
  try {
    const response = await browserFetch(
      `/classes/${classSessionId}/notes/${noteId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos actualizar la nota.',
        ),
      };
    }
    const parsed = classNoteResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.note };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function deleteClassSessionNoteBrowser(
  classSessionId: string,
  noteId: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(
      `/classes/${classSessionId}/notes/${noteId}`,
      { method: 'DELETE' },
    );
    if (!response.ok && response.status !== 204) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos eliminar la nota.',
        ),
      };
    }
    return { ok: true, data: null };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export function personFullName(person: {
  firstName: string;
  lastName: string;
}): string {
  return `${person.firstName} ${person.lastName}`;
}

export const teacherAvailabilityLabels: Record<
  Teacher['availability'],
  string
> = {
  AVAILABLE: 'Disponible',
  UNAVAILABLE: 'No disponible',
  LIMITED: 'Disponibilidad limitada',
};

export const courseTypeLabels: Record<CourseType, string> = {
  REGULAR: 'Regular',
  TEACHER_TRAINING: 'Formación docente',
};

export const courseServiceTypeLabels: Record<CourseServiceType, string> = {
  ONE_TO_ONE_60: 'Individual · 60 min',
  ONE_TO_ONE_90: 'Individual · 90 min',
  GROUP_120: 'Grupal · 120 min',
};

/** Convert major units (e.g. "1500.50") to integer minor-unit string. */
export function priceMajorToAmountMinor(
  major: string,
): string | null {
  const trimmed = major.trim();
  if (!trimmed) return null;
  if (!/^\d+([.,]\d{1,2})?$/.test(trimmed)) return null;
  const normalized = trimmed.replace(',', '.');
  const [whole = '0', fraction = ''] = normalized.split('.');
  const cents = `${fraction}00`.slice(0, 2);
  const minor = `${whole}${cents}`.replace(/^0+(?=\d)/, '');
  return minor === '' ? '0' : minor;
}

/** Display amountMinor (integer string) as major units for forms. */
export function amountMinorToPriceMajor(
  amountMinor: string | null,
): string {
  if (!amountMinor) return '';
  const padded = amountMinor.padStart(3, '0');
  const whole = padded.slice(0, -2).replace(/^0+(?=\d)/, '') || '0';
  const cents = padded.slice(-2);
  return cents === '00' ? whole : `${whole}.${cents}`;
}

export async function listMaterialsBrowser(
  scope: MaterialsScope,
): Promise<BrowserApiResult<Material[]>> {
  try {
    const response = await browserFetch(materialsListPath(scope));
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: materialMutationErrorMessage(response.status, 'list'),
      };
    }
    const parsed = materialListResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.materials };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createMaterialLinkBrowser(
  body: CreateMaterialLinkRequest,
): Promise<BrowserApiResult<Material>> {
  const validated = createMaterialRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá título y URL (HTTPS absoluto).',
    };
  }
  try {
    const response = await browserFetch('/materials', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: materialMutationErrorMessage(response.status, 'create'),
      };
    }
    const parsed = materialResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.material };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createMaterialUploadBrowser(
  body: CreateMaterialUploadRequest,
): Promise<BrowserApiResult<MaterialUploadResponse>> {
  const validated = createMaterialUploadRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá el archivo (tipo, tamaño y nombre).',
    };
  }
  try {
    const response = await browserFetch('/materials/uploads', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: materialMutationErrorMessage(response.status, 'upload'),
      };
    }
    const parsed = materialUploadResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: materialMutationErrorMessage(503, 'upload'),
    };
  }
}

/** Step 2 of FILE upload: PUT bytes directly to the presigned MinIO/Spaces URL. */
export async function putMaterialFileToStorageBrowser(
  uploadUrl: string,
  file: File,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: materialStoragePutErrorMessage(response.status),
      };
    }
    return { ok: true, data: null };
  } catch {
    return {
      ok: false,
      status: 503,
      message: materialStoragePutErrorMessage(0),
    };
  }
}

export async function completeMaterialUploadBrowser(
  id: string,
): Promise<BrowserApiResult<Material>> {
  try {
    const response = await browserFetch(`/materials/${id}/complete`, {
      method: 'POST',
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: materialMutationErrorMessage(response.status, 'complete'),
      };
    }
    const parsed = materialResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.material };
  } catch {
    return {
      ok: false,
      status: 503,
      message: materialMutationErrorMessage(503, 'complete'),
    };
  }
}

export async function updateMaterialBrowser(
  id: string,
  body: UpdateMaterialRequest,
): Promise<BrowserApiResult<Material>> {
  const validated = updateMaterialRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá título y descripción.',
    };
  }
  try {
    const response = await browserFetch(`/materials/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: materialMutationErrorMessage(response.status, 'update'),
      };
    }
    const parsed = materialResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.material };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function deleteMaterialBrowser(
  id: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(`/materials/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok && response.status !== 204) {
      return {
        ok: false,
        status: response.status,
        message: materialMutationErrorMessage(response.status, 'delete'),
      };
    }
    return { ok: true, data: null };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function downloadMaterialBrowser(
  id: string,
): Promise<BrowserApiResult<MaterialDownloadResponse>> {
  try {
    const response = await browserFetch(`/materials/${id}/download`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: materialMutationErrorMessage(response.status, 'download'),
      };
    }
    const parsed = materialDownloadResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: materialMutationErrorMessage(503, 'download'),
    };
  }
}

/**
 * Full FILE upload: intent → PUT to storage → complete.
 * Does not fake success if MinIO/Spaces is unreachable.
 */
export async function uploadMaterialFileBrowser(
  body: CreateMaterialUploadRequest,
  file: File,
  onProgress?: (phase: 'intent' | 'storage' | 'complete') => void,
): Promise<BrowserApiResult<Material>> {
  onProgress?.('intent');
  const intent = await createMaterialUploadBrowser(body);
  if (!intent.ok) return intent;

  onProgress?.('storage');
  const put = await putMaterialFileToStorageBrowser(intent.data.uploadUrl, file);
  if (!put.ok) return put;

  onProgress?.('complete');
  const completed = await completeMaterialUploadBrowser(intent.data.material.id);
  if (!completed.ok) return completed;
  if (completed.data.uploadStatus !== 'READY') {
    return {
      ok: false,
      status: 500,
      message: 'El archivo no quedó disponible. Intentá de nuevo.',
    };
  }
  return completed;
}

export async function listPermissionCatalogBrowser(): Promise<
  BrowserApiResult<PermissionRef[]>
> {
  try {
    const response = await browserFetch('/permissions/catalog');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: identityMutationErrorMessage(response.status, 'permission'),
      };
    }
    const parsed = permissionListResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.permissions };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listAdministrativePermissionGrantsBrowser(): Promise<
  BrowserApiResult<PermissionRef[]>
> {
  try {
    const response = await browserFetch('/roles/administrative/permissions');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: identityMutationErrorMessage(response.status, 'permission'),
      };
    }
    const parsed = permissionListResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.permissions };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function grantAdministrativePermissionBrowser(
  body: ManagePermissionRequest,
): Promise<BrowserApiResult<PermissionRef>> {
  const validated = managePermissionRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Ese permiso no está en el catálogo.',
    };
  }
  try {
    const response = await browserFetch('/roles/administrative/permissions', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: identityMutationErrorMessage(response.status, 'permission'),
      };
    }
    const parsed = permissionMutationResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.permission };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function revokeAdministrativePermissionBrowser(
  body: ManagePermissionRequest,
): Promise<BrowserApiResult<null>> {
  const validated = managePermissionRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Ese permiso no está en el catálogo.',
    };
  }
  try {
    const response = await browserFetch('/roles/administrative/permissions', {
      method: 'DELETE',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok && response.status !== 204) {
      return {
        ok: false,
        status: response.status,
        message: identityMutationErrorMessage(response.status, 'permission'),
      };
    }
    return { ok: true, data: null };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

// ---------------------------------------------------------------------------
// Finance (Stage 6B-2 / 6C)
// ---------------------------------------------------------------------------

export async function getFinanceSettingsBrowser(): Promise<
  BrowserApiResult<FinanceSettings>
> {
  try {
    const response = await browserFetch('/finance/settings');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar la configuración financiera.',
        ),
      };
    }
    const parsed = financeSettingsResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.settings };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateFinanceSettingsBrowser(input: {
  academyPercentage?: AcademyPercentage;
  classCancellationNoticeHours?: number;
}): Promise<BrowserApiResult<FinanceSettings>> {
  const validated = updateFinanceSettingsRequestSchema.safeParse(input);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message:
        'Indicá un porcentaje de academia válido y/o horas de aviso de cancelación (1–720).',
    };
  }
  try {
    const response = await browserFetch('/finance/settings', {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos guardar la configuración financiera.',
        ),
      };
    }
    const parsed = financeSettingsResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.settings };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listChargesBrowser(
  query: ChargeListQuery = {},
): Promise<BrowserApiResult<Charge[]>> {
  try {
    const params = new URLSearchParams();
    if (query.studentId) params.set('studentId', query.studentId);
    if (query.teacherId) params.set('teacherId', query.teacherId);
    if (query.courseId) params.set('courseId', query.courseId);
    if (query.classSessionId) params.set('classSessionId', query.classSessionId);
    if (query.status) params.set('status', query.status);
    if (query.currency) params.set('currency', query.currency);
    const qs = params.toString();
    const response = await browserFetch(
      `/finance/charges${qs ? `?${qs}` : ''}`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos listar los cargos.'),
      };
    }
    const parsed = chargeListResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.charges };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createChargeBrowser(
  body: CreateChargeRequest,
): Promise<BrowserApiResult<Charge>> {
  const validated = createChargeRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos del cargo (sesión o matrícula + período).',
    };
  }
  try {
    const response = await browserFetch('/finance/charges', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos crear el cargo.'),
      };
    }
    const parsed = chargeResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.charge };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function cancelChargeBrowser(
  chargeId: string,
): Promise<BrowserApiResult<Charge>> {
  if (!chargeId) {
    return {
      ok: false,
      status: 400,
      message: 'Falta el identificador del cargo.',
    };
  }
  try {
    const response = await browserFetch(`/finance/charges/${chargeId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos anular el cargo abierto.',
        ),
      };
    }
    const parsed = chargeResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.charge };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listPaymentsBrowser(
  query: PaymentListQuery = {},
): Promise<BrowserApiResult<Payment[]>> {
  try {
    const params = new URLSearchParams();
    if (query.studentId) params.set('studentId', query.studentId);
    if (query.teacherId) params.set('teacherId', query.teacherId);
    if (query.chargeId) params.set('chargeId', query.chargeId);
    if (query.status) params.set('status', query.status);
    if (query.currency) params.set('currency', query.currency);
    if (query.provider) params.set('provider', query.provider);
    const qs = params.toString();
    const response = await browserFetch(
      `/finance/payments${qs ? `?${qs}` : ''}`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos listar los pagos.',
        ),
      };
    }
    const parsed = paymentListResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.payments };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createPaymentBrowser(
  body: CreatePaymentRequest,
): Promise<BrowserApiResult<Payment>> {
  const validated = createPaymentRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá cargo, proveedor y clave de idempotencia.',
    };
  }
  try {
    const response = await browserFetch('/finance/payments', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos crear el pago.'),
      };
    }
    const parsed = paymentResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.payment };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function succeedManualPaymentBrowser(
  paymentId: string,
): Promise<BrowserApiResult<Payment>> {
  try {
    const response = await browserFetch(
      `/finance/payments/${paymentId}/succeed`,
      { method: 'POST', body: JSON.stringify({}) },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos confirmar el pago manual.',
        ),
      };
    }
    const parsed = paymentResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.payment };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function refundPaymentBrowser(
  paymentId: string,
  reason?: string,
): Promise<BrowserApiResult<{ refund: Refund; payment: Payment }>> {
  const validated = createRefundRequestSchema.safeParse(
    reason ? { reason } : {},
  );
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Motivo de reembolso inválido.',
    };
  }
  try {
    const response = await browserFetch(
      `/finance/payments/${paymentId}/refunds`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos procesar el reembolso.',
        ),
      };
    }
    const parsed = refundResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return {
      ok: true,
      data: { refund: parsed.data.refund, payment: parsed.data.payment },
    };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listAllocationsBrowser(
  query: AllocationListQuery = {},
): Promise<BrowserApiResult<RevenueAllocation[]>> {
  try {
    const params = new URLSearchParams();
    if (query.studentId) params.set('studentId', query.studentId);
    if (query.teacherId) params.set('teacherId', query.teacherId);
    if (query.paymentId) params.set('paymentId', query.paymentId);
    if (query.chargeId) params.set('chargeId', query.chargeId);
    if (query.kind) params.set('kind', query.kind);
    if (query.currency) params.set('currency', query.currency);
    const qs = params.toString();
    const response = await browserFetch(
      `/finance/allocations${qs ? `?${qs}` : ''}`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos listar las asignaciones de ingresos.',
        ),
      };
    }
    const parsed = revenueAllocationListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.allocations };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listSettlementsBrowser(
  query: SettlementListQuery = {},
): Promise<BrowserApiResult<TeacherSettlement[]>> {
  try {
    const params = new URLSearchParams();
    if (query.teacherId) params.set('teacherId', query.teacherId);
    if (query.status) params.set('status', query.status);
    if (query.currency) params.set('currency', query.currency);
    const qs = params.toString();
    const response = await browserFetch(
      `/finance/settlements${qs ? `?${qs}` : ''}`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos listar las liquidaciones.',
        ),
      };
    }
    const parsed = teacherSettlementListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.settlements };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createSettlementBrowser(
  body: CreateTeacherSettlementRequest,
): Promise<BrowserApiResult<TeacherSettlement>> {
  const validated = createTeacherSettlementRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá profesor, período y moneda de la liquidación.',
    };
  }
  try {
    const response = await browserFetch('/finance/settlements', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos crear la liquidación.',
        ),
      };
    }
    const parsed = teacherSettlementResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.settlement };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function markSettlementPaidBrowser(
  settlementId: string,
  note?: string,
): Promise<BrowserApiResult<TeacherSettlement>> {
  const validated = markTeacherSettlementPaidRequestSchema.safeParse(
    note ? { note } : {},
  );
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Nota de liquidación inválida.',
    };
  }
  try {
    const response = await browserFetch(
      `/finance/settlements/${settlementId}/mark-paid`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos marcar la liquidación como pagada.',
        ),
      };
    }
    const parsed = teacherSettlementResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.settlement };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listFinanceSubmissionsBrowser(
  query: Partial<AdminPaymentSubmissionListQuery> = {},
): Promise<
  BrowserApiResult<{
    submissions: AdminPaymentSubmission[]
    total: number
    limit: number
    offset: number
  }>
> {
  try {
    const params = new URLSearchParams()
    if (query.status) params.set('status', query.status)
    if (query.chargeId) params.set('chargeId', query.chargeId)
    if (query.studentId) params.set('studentId', query.studentId)
    if (query.limit !== undefined) params.set('limit', String(query.limit))
    if (query.offset !== undefined) params.set('offset', String(query.offset))
    const qs = params.toString()
    const response = await browserFetch(
      `/finance/submissions${qs ? `?${qs}` : ''}`,
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar los comprobantes.',
        ),
      }
    }
    const parsed = adminPaymentSubmissionListResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      }
    }
    return { ok: true, data: parsed.data }
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    }
  }
}

export async function reviewFinanceSubmissionBrowser(
  submissionId: string,
  body: ReviewPaymentSubmissionRequest,
): Promise<BrowserApiResult<AdminPaymentSubmission>> {
  const validated = reviewPaymentSubmissionRequestSchema.safeParse(body)
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá la acción y la nota administrativa.',
    }
  }
  try {
    const response = await browserFetch(
      `/finance/submissions/${encodeURIComponent(submissionId)}/review`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos actualizar el comprobante.',
        ),
      }
    }
    const parsed = adminPaymentSubmissionResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      }
    }
    return { ok: true, data: parsed.data.submission }
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    }
  }
}

export async function getFinanceSubmissionReceiptBrowser(
  submissionId: string,
): Promise<BrowserApiResult<ReceiptDownloadResponse>> {
  try {
    const response = await browserFetch(
      `/finance/submissions/${encodeURIComponent(submissionId)}/receipt`,
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos obtener el comprobante.',
        ),
      }
    }
    const parsed = receiptDownloadResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      }
    }
    return { ok: true, data: parsed.data }
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    }
  }
}

export async function approveFinanceSubmissionBrowser(
  submissionId: string,
  body: ApprovePaymentSubmissionRequest,
): Promise<BrowserApiResult<AdminPaymentSubmission>> {
  const validated = approvePaymentSubmissionRequestSchema.safeParse(body)
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Debés confirmar explícitamente que recibiste el dinero.',
    }
  }
  try {
    const response = await browserFetch(
      `/finance/submissions/${encodeURIComponent(submissionId)}/approve`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos aprobar el comprobante.',
        ),
      }
    }
    const parsed = adminPaymentSubmissionResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      }
    }
    return { ok: true, data: parsed.data.submission }
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    }
  }
}

export async function listFinanceSubmissionEventsBrowser(
  submissionId: string,
): Promise<BrowserApiResult<PaymentSubmissionEvent[]>> {
  try {
    const response = await browserFetch(
      `/finance/submissions/${encodeURIComponent(submissionId)}/events`,
    )
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar el historial.',
        ),
      }
    }
    const parsed = paymentSubmissionEventListResponseSchema.safeParse(
      await response.json(),
    )
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      }
    }
    return { ok: true, data: parsed.data.events }
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    }
  }
}

export async function provisionAdministrativeBrowser(
  body: CreateAdministrativeRequest,
): Promise<BrowserApiResult<Administrative>> {
  const validated = createAdministrativeRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message:
        'Revisá email, contraseña (mín. 12 caracteres), nombre y salario opcional.',
    };
  }
  try {
    const response = await browserFetch('/users/administratives', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: identityMutationErrorMessage(
          response.status,
          'administrative',
        ),
      };
    }
    const parsed = administrativeResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.administrative };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listAdministrativesBrowser(): Promise<
  BrowserApiResult<Administrative[]>
> {
  try {
    const response = await browserFetch('/administratives');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: identityMutationErrorMessage(response.status, 'administrative'),
      };
    }
    const parsed = administrativeListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.administratives };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getAdministrativeBrowser(
  id: string,
): Promise<BrowserApiResult<Administrative>> {
  try {
    const response = await browserFetch(`/administratives/${id}`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          response.status === 404
            ? 'Administrativo no encontrado.'
            : identityMutationErrorMessage(response.status, 'administrative'),
      };
    }
    const parsed = administrativeResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.administrative };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateAdministrativeBrowser(
  id: string,
  body: UpdateAdministrativeRequest,
): Promise<BrowserApiResult<Administrative>> {
  const validated = updateAdministrativeRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos del administrativo.',
    };
  }
  try {
    const response = await browserFetch(`/administratives/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: identityMutationErrorMessage(
          response.status,
          'administrative',
        ),
      };
    }
    const parsed = administrativeResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.administrative };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function deactivateAdministrativeBrowser(
  id: string,
): Promise<BrowserApiResult<Administrative>> {
  try {
    const response = await browserFetch(`/administratives/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          response.status === 404
            ? 'Administrativo no encontrado.'
            : identityMutationErrorMessage(response.status, 'administrative'),
      };
    }
    const parsed = administrativeResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.administrative };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function purgeAdministrativeBrowser(
  id: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(`/administratives/${id}/permanent`, {
      method: 'DELETE',
    });
    if (response.status === 204) {
      return { ok: true, data: null };
    }
    if (!response.ok) {
      let message = identityMutationErrorMessage(
        response.status,
        'administrative',
      );
      if (response.status === 409) {
        message =
          'No se puede borrar: desactivalo primero o hay registros vinculados.';
      } else if (response.status === 404) {
        message = 'Administrativo no encontrado.';
      }
      return { ok: false, status: response.status, message };
    }
    return { ok: true, data: null };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getGoogleMeetStatusBrowser(): Promise<
  BrowserApiResult<GoogleMeetStatusResponse>
> {
  try {
    const response = await browserFetch('/google-meet/status');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: 'No pudimos consultar el estado de Google Meet.',
      };
    }
    const parsed = googleMeetStatusResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getZoomStatusBrowser(): Promise<
  BrowserApiResult<{ configured: boolean }>
> {
  try {
    const response = await browserFetch('/zoom/status');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: 'No pudimos consultar el estado de Zoom.',
      };
    }
    const parsed = zoomStatusResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listEmailTemplatesBrowser(): Promise<
  BrowserApiResult<EmailTemplateListResponse>
> {
  try {
    const response = await browserFetch('/email-templates');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          response.status === 403
            ? 'No tenés permiso para editar plantillas de email.'
            : 'No pudimos cargar las plantillas de email.',
      };
    }
    const parsed = emailTemplateListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateEmailTemplateBrowser(
  body: UpdateEmailTemplateRequest,
): Promise<BrowserApiResult<EmailTemplate>> {
  const validated = updateEmailTemplateRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá el asunto y el cuerpo del mail.',
    };
  }
  try {
    const response = await browserFetch('/email-templates', {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          response.status === 403
            ? 'No tenés permiso para editar plantillas de email.'
            : 'No pudimos guardar la plantilla.',
      };
    }
    const parsed = emailTemplateResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.template };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

// —— Membership catalog (S11-MEM-02) ——

function membershipError(status: number, fallback: string): string {
  if (status === 403) return 'No tenés permiso para administrar planes.';
  if (status === 409) {
    return 'Ya existe un plan con ese código o no se puede dejar el catálogo sin planes activos.';
  }
  return genericError(status, fallback);
}

async function membershipRequest<T>(
  path: string,
  init: RequestInit | undefined,
  parse: (json: unknown) => T | null,
  fallback: string,
): Promise<BrowserApiResult<T>> {
  try {
    const response = await browserFetch(path, init);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: membershipError(response.status, fallback),
      };
    }
    const data = parse(await response.json());
    if (data === null) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

function parseMembershipPlanList(json: unknown): MembershipPlan[] | null {
  const parsed = membershipPlanListResponseSchema.safeParse(json);
  return parsed.success ? parsed.data.plans : null;
}

function parseMembershipPlan(json: unknown): MembershipPlan | null {
  const parsed = membershipPlanResponseSchema.safeParse(json);
  return parsed.success ? parsed.data.plan : null;
}

function parseMembershipPlanHistory(
  json: unknown,
): MembershipPlanRevision[] | null {
  const parsed = membershipPlanHistoryResponseSchema.safeParse(json);
  return parsed.success ? parsed.data.revisions : null;
}

/** Active plans + benefits. Any authenticated role. */
export function getMembershipCatalogBrowser(): Promise<
  BrowserApiResult<MembershipCatalogResponse>
> {
  return membershipRequest(
    '/membership/catalog',
    undefined,
    (json) => {
      const parsed = membershipCatalogResponseSchema.safeParse(json);
      return parsed.success ? parsed.data : null;
    },
    'No pudimos cargar los planes.',
  );
}

/** All plans incl. inactive. SUPER_ADMIN / DIRECTOR / ADMINISTRATIVE. */
export function listMembershipPlansBrowser(): Promise<
  BrowserApiResult<MembershipPlan[]>
> {
  return membershipRequest(
    '/membership/plans',
    undefined,
    parseMembershipPlanList,
    'No pudimos cargar los planes de membresía.',
  );
}

/** Append-only price/copy history, newest first. SUPER_ADMIN / DIRECTOR. */
export function listMembershipPlanHistoryBrowser(
  id: string,
): Promise<BrowserApiResult<MembershipPlanRevision[]>> {
  return membershipRequest(
    `/membership/plans/${encodeURIComponent(id)}/history`,
    undefined,
    parseMembershipPlanHistory,
    'No pudimos cargar el historial de precios.',
  );
}

export function createMembershipPlanBrowser(
  body: CreateMembershipPlanRequest,
): Promise<BrowserApiResult<MembershipPlan>> {
  const validated = createMembershipPlanRequestSchema.safeParse(body);
  if (!validated.success) {
    return Promise.resolve({
      ok: false,
      status: 400,
      message: 'Revisá los datos del plan.',
    });
  }
  return membershipRequest(
    '/membership/plans',
    { method: 'POST', body: JSON.stringify(validated.data) },
    parseMembershipPlan,
    'No pudimos crear el plan.',
  );
}

export function updateMembershipPlanBrowser(
  id: string,
  body: UpdateMembershipPlanRequest,
): Promise<BrowserApiResult<MembershipPlan>> {
  const validated = updateMembershipPlanRequestSchema.safeParse(body);
  if (!validated.success) {
    return Promise.resolve({
      ok: false,
      status: 400,
      message: 'Revisá los datos del plan (nombre, precios y ahorro).',
    });
  }
  return membershipRequest(
    `/membership/plans/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(validated.data) },
    parseMembershipPlan,
    'No pudimos guardar el plan.',
  );
}

export function setMembershipPlanActiveBrowser(
  id: string,
  active: boolean,
): Promise<BrowserApiResult<MembershipPlan>> {
  return membershipRequest(
    `/membership/plans/${encodeURIComponent(id)}/${active ? 'activate' : 'deactivate'}`,
    { method: 'POST' },
    parseMembershipPlan,
    active
      ? 'No pudimos activar el plan.'
      : 'No pudimos desactivar el plan.',
  );
}

export function reorderMembershipPlansBrowser(
  orderedIds: string[],
): Promise<BrowserApiResult<MembershipPlan[]>> {
  const validated = reorderMembershipPlansRequestSchema.safeParse({
    orderedIds,
  });
  if (!validated.success) {
    return Promise.resolve({
      ok: false,
      status: 400,
      message: 'Orden inválido.',
    });
  }
  return membershipRequest(
    '/membership/plans/reorder',
    { method: 'PATCH', body: JSON.stringify(validated.data) },
    parseMembershipPlanList,
    'No pudimos reordenar los planes.',
  );
}

// —— Online courses (async) ——

const onlineCourseModuleListSchema = z.object({
  modules: z.array(onlineCourseModuleSchema),
});
const onlineCourseModuleResponseSchema = z.object({
  module: onlineCourseModuleSchema,
});
const onlineLessonListSchema = z.object({
  lessons: z.array(onlineLessonSchema),
});
const onlineLessonResponseSchema = z.object({
  lesson: onlineLessonSchema,
});
const onlineLessonAssetListSchema = z.object({
  assets: z.array(onlineLessonAssetSchema),
});
const onlineLessonAssetResponseSchema = z.object({
  asset: onlineLessonAssetSchema,
});
const onlineCourseAccessResponseSchema = z.object({
  access: onlineCourseAccessSchema,
});
const onlineLessonProgressResponseSchema = z.object({
  progress: onlineLessonProgressSchema,
});
const studentOnlineQuizResponseSchema = z.object({
  quiz: onlineQuizPublicSchema,
});

export const onlineCourseStatusLabels: Record<OnlineCourseStatus, string> = {
  DRAFT: 'Borrador',
  PUBLISHED: 'Publicado',
  ARCHIVED: 'Archivado',
};

export const onlineCourseAccessModeLabels: Record<
  OnlineCourseAccessMode,
  string
> = {
  OPEN: 'Libre',
  LINEAR: 'Lineal',
};

export function slugifyOnlineCourseTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export async function getSessionBrowser(): Promise<
  BrowserApiResult<SessionUser | null>
> {
  try {
    const response = await browserFetch('/auth/me');
    if (response.status === 401) {
      return { ok: true, data: null };
    }
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos verificar tu sesión.'),
      };
    }
    const parsed = sessionResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.user };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateTimezoneBrowser(
  body: UpdateTimezoneRequest,
): Promise<BrowserApiResult<SessionResponse>> {
  const validated = updateTimezoneRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Elegí una zona horaria IANA válida o la de la academia.',
    };
  }

  try {
    const response = await browserFetch('/auth/me/timezone', {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (response.status === 401) {
      return {
        ok: false,
        status: 401,
        message: 'Tu sesión expiró. Volvé a iniciar sesión.',
      };
    }
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos guardar la zona horaria.',
        ),
      };
    }
    const parsed = sessionResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function changePasswordBrowser(
  body: PasswordChangeRequest,
): Promise<BrowserApiResult<{ ok: true }>> {
  const validated = passwordChangeRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá la contraseña actual y la nueva (mínimo 12 caracteres).',
    };
  }

  try {
    const response = await browserFetch('/auth/password/change', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (response.status === 401) {
      return {
        ok: false,
        status: 401,
        message: 'Tu sesión expiró. Volvé a iniciar sesión.',
      };
    }
    if (response.status === 429) {
      return {
        ok: false,
        status: 429,
        message: 'Demasiados intentos. Esperá unos minutos e intentá de nuevo.',
      };
    }
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          response.status === 400
            ? 'La contraseña actual no es correcta o la nueva no es válida.'
            : genericError(
                response.status,
                'No pudimos actualizar la contraseña.',
              ),
      };
    }
    const parsed = passwordChangeResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listOnlineCoursesBrowser(): Promise<
  BrowserApiResult<OnlineCourse[]>
> {
  try {
    const response = await browserFetch('/online-courses');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar los cursos online.',
        ),
      };
    }
    const parsed = onlineCourseListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.courses };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getOnlineCourseBrowser(
  id: string,
): Promise<BrowserApiResult<OnlineCourse>> {
  try {
    const response = await browserFetch(`/online-courses/${id}`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar el curso online.',
        ),
      };
    }
    const parsed = onlineCourseResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.course };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createOnlineCourseBrowser(
  body: CreateOnlineCourseRequest,
): Promise<BrowserApiResult<OnlineCourse>> {
  const validated = createOnlineCourseRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá título, slug y el resto de los datos.',
    };
  }
  try {
    const response = await browserFetch('/online-courses', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos crear el curso online.',
        ),
      };
    }
    const parsed = onlineCourseResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.course };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateOnlineCourseBrowser(
  id: string,
  body: UpdateOnlineCourseRequest,
): Promise<BrowserApiResult<OnlineCourse>> {
  const validated = updateOnlineCourseRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(`/online-courses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      let apiMessage: string | undefined;
      try {
        const body = (await response.json()) as {
          error?: { message?: string };
        };
        apiMessage = body.error?.message;
      } catch {
        /* ignore */
      }
      return {
        ok: false,
        status: response.status,
        message:
          apiMessage ??
          genericError(
            response.status,
            'No pudimos actualizar el curso online.',
          ),
      };
    }
    const parsed = onlineCourseResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.course };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

async function onlineCourseStatusActionBrowser(
  id: string,
  action: 'publish' | 'unpublish' | 'archive' | 'restore',
  fallback: string,
): Promise<BrowserApiResult<OnlineCourse>> {
  try {
    const response = await browserFetch(`/online-courses/${id}/${action}`, {
      method: 'POST',
    });
    if (!response.ok) {
      let apiMessage: string | undefined;
      try {
        const body = (await response.json()) as {
          error?: { message?: string };
        };
        apiMessage = body.error?.message;
      } catch {
        /* ignore */
      }
      return {
        ok: false,
        status: response.status,
        message: apiMessage ?? genericError(response.status, fallback),
      };
    }
    const parsed = onlineCourseResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.course };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export function publishOnlineCourseBrowser(id: string) {
  return onlineCourseStatusActionBrowser(
    id,
    'publish',
    'No pudimos publicar el curso.',
  );
}

export function unpublishOnlineCourseBrowser(id: string) {
  return onlineCourseStatusActionBrowser(
    id,
    'unpublish',
    'No pudimos despublicar el curso.',
  );
}

export function archiveOnlineCourseBrowser(id: string) {
  return onlineCourseStatusActionBrowser(
    id,
    'archive',
    'No pudimos archivar el curso.',
  );
}

export function restoreOnlineCourseBrowser(id: string) {
  return onlineCourseStatusActionBrowser(
    id,
    'restore',
    'No pudimos restaurar el curso.',
  );
}

export async function purgeOnlineCourseBrowser(
  id: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(`/online-courses/${id}/permanent`, {
      method: 'DELETE',
    });
    if (response.status === 204) return { ok: true, data: null };
    return {
      ok: false,
      status: response.status,
      message: await purgeErrorMessage(
        response,
        'No pudimos borrar el curso online.',
      ),
    };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listOnlineCourseModulesBrowser(
  courseId: string,
): Promise<BrowserApiResult<OnlineCourseModule[]>> {
  try {
    const response = await browserFetch(`/online-courses/${courseId}/modules`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos cargar los módulos.'),
      };
    }
    const parsed = onlineCourseModuleListSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.modules };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createOnlineCourseModuleBrowser(
  courseId: string,
  body: CreateOnlineCourseModuleRequest,
): Promise<BrowserApiResult<OnlineCourseModule>> {
  const validated = createOnlineCourseModuleRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Ingresá un título de módulo válido.',
    };
  }
  try {
    const response = await browserFetch(`/online-courses/${courseId}/modules`, {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos crear el módulo.'),
      };
    }
    const parsed = onlineCourseModuleResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.module };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateOnlineCourseModuleBrowser(
  courseId: string,
  moduleId: string,
  body: UpdateOnlineCourseModuleRequest,
): Promise<BrowserApiResult<OnlineCourseModule>> {
  const validated = updateOnlineCourseModuleRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos del módulo.',
    };
  }
  try {
    const response = await browserFetch(
      `/online-courses/${courseId}/modules/${moduleId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos actualizar el módulo.',
        ),
      };
    }
    const parsed = onlineCourseModuleResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.module };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function reorderOnlineCourseModulesBrowser(
  courseId: string,
  moduleIds: string[],
): Promise<BrowserApiResult<OnlineCourseModule[]>> {
  const validated = reorderOnlineCourseModulesRequestSchema.safeParse({
    moduleIds,
  });
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'No pudimos reordenar los módulos.',
    };
  }
  try {
    const response = await browserFetch(
      `/online-courses/${courseId}/modules/reorder`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos reordenar los módulos.',
        ),
      };
    }
    const parsed = onlineCourseModuleListSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.modules };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listOnlineLessonsBrowser(
  courseId: string,
  moduleId: string,
): Promise<BrowserApiResult<OnlineLesson[]>> {
  try {
    const response = await browserFetch(
      `/online-courses/${courseId}/modules/${moduleId}/lessons`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos cargar las lecciones.'),
      };
    }
    const parsed = onlineLessonListSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.lessons };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createOnlineLessonBrowser(
  courseId: string,
  moduleId: string,
  body: CreateOnlineLessonRequest,
): Promise<BrowserApiResult<OnlineLesson>> {
  const validated = createOnlineLessonRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Ingresá un título de lección válido.',
    };
  }
  try {
    const response = await browserFetch(
      `/online-courses/${courseId}/modules/${moduleId}/lessons`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos crear la lección.'),
      };
    }
    const parsed = onlineLessonResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.lesson };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateOnlineLessonBrowser(
  courseId: string,
  moduleId: string,
  lessonId: string,
  body: UpdateOnlineLessonRequest,
): Promise<BrowserApiResult<OnlineLesson>> {
  const validated = updateOnlineLessonRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos de la lección.',
    };
  }
  try {
    const response = await browserFetch(
      `/online-courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos actualizar la lección.',
        ),
      };
    }
    const parsed = onlineLessonResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.lesson };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function reorderOnlineLessonsBrowser(
  courseId: string,
  moduleId: string,
  lessonIds: string[],
): Promise<BrowserApiResult<OnlineLesson[]>> {
  const validated = reorderOnlineLessonsRequestSchema.safeParse({ lessonIds });
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'No pudimos reordenar las lecciones.',
    };
  }
  try {
    const response = await browserFetch(
      `/online-courses/${courseId}/modules/${moduleId}/lessons/reorder`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos reordenar las lecciones.',
        ),
      };
    }
    const parsed = onlineLessonListSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.lessons };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listOnlineLessonAssetsBrowser(
  lessonId: string,
): Promise<BrowserApiResult<OnlineLessonAsset[]>> {
  try {
    const response = await browserFetch(
      `/online-courses/lessons/${lessonId}/assets`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar los contenidos de la lección.',
        ),
      };
    }
    const parsed = onlineLessonAssetListSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.assets };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createOnlineLessonAssetBrowser(
  lessonId: string,
  body: CreateOnlineLessonAssetRequest,
): Promise<BrowserApiResult<OnlineLessonAsset>> {
  const validated = createOnlineLessonAssetRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá el contenido (texto o URL HTTPS).',
    };
  }
  try {
    const response = await browserFetch(
      `/online-courses/lessons/${lessonId}/assets`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos agregar el contenido.',
        ),
      };
    }
    const parsed = onlineLessonAssetResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.asset };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createOnlineLessonAssetUploadBrowser(
  lessonId: string,
  body: CreateOnlineLessonAssetUploadRequest,
): Promise<BrowserApiResult<OnlineLessonAssetUploadResponse>> {
  const validated = createOnlineLessonAssetUploadRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá el archivo (tipo, tamaño y nombre).',
    };
  }
  try {
    const response = await browserFetch(
      `/online-courses/lessons/${lessonId}/assets/uploads`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos preparar la subida del documento.',
        ),
      };
    }
    const parsed = onlineLessonAssetUploadResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function completeOnlineLessonAssetUploadBrowser(
  assetId: string,
): Promise<BrowserApiResult<OnlineLessonAsset>> {
  try {
    const response = await browserFetch(
      `/online-courses/assets/${assetId}/complete`,
      { method: 'POST' },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos completar la subida del documento.',
        ),
      };
    }
    const parsed = onlineLessonAssetResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.asset };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

/** DOCUMENT upload: intent → PUT storage → complete. */
export async function uploadOnlineLessonDocumentBrowser(
  lessonId: string,
  body: CreateOnlineLessonAssetUploadRequest,
  file: File,
  onProgress?: (phase: 'intent' | 'storage' | 'complete') => void,
): Promise<BrowserApiResult<OnlineLessonAsset>> {
  onProgress?.('intent');
  const intent = await createOnlineLessonAssetUploadBrowser(lessonId, body);
  if (!intent.ok) return intent;

  onProgress?.('storage');
  const put = await putMaterialFileToStorageBrowser(
    intent.data.uploadUrl,
    file,
  );
  if (!put.ok) return put;

  onProgress?.('complete');
  const completed = await completeOnlineLessonAssetUploadBrowser(
    intent.data.asset.id,
  );
  if (!completed.ok) return completed;
  if (completed.data.uploadStatus !== 'READY') {
    return {
      ok: false,
      status: 500,
      message: 'El archivo no quedó disponible. Intentá de nuevo.',
    };
  }
  return completed;
}

export async function deleteOnlineLessonAssetBrowser(
  assetId: string,
): Promise<BrowserApiResult<null>> {
  try {
    const response = await browserFetch(`/online-courses/assets/${assetId}`, {
      method: 'DELETE',
    });
    if (!response.ok && response.status !== 204) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos eliminar el contenido.',
        ),
      };
    }
    return { ok: true, data: null };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function downloadOnlineLessonAssetBrowser(
  assetId: string,
): Promise<BrowserApiResult<OnlineLessonAssetDownloadResponse>> {
  try {
    const response = await browserFetch(
      `/online-courses/assets/${assetId}/download`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos obtener el enlace de descarga.',
        ),
      };
    }
    const parsed = onlineLessonAssetDownloadResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listPublicOnlineCoursesBrowser(): Promise<
  BrowserApiResult<PublicOnlineCourseListResponse['courses']>
> {
  try {
    const response = await browserFetch('/public/online-courses');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar el catálogo de cursos.',
        ),
      };
    }
    const parsed = publicOnlineCourseListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.courses };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getPublicOnlineCourseBrowser(
  slug: string,
): Promise<BrowserApiResult<PublicOnlineCourse>> {
  try {
    const response = await browserFetch(`/public/online-courses/${slug}`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar el curso.',
        ),
      };
    }
    const parsed = publicOnlineCourseResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.course };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listStudentOnlineCoursesBrowser(): Promise<
  BrowserApiResult<OnlineCourse[]>
> {
  try {
    const response = await browserFetch('/students/me/online-courses');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar tus cursos online.',
        ),
      };
    }
    const parsed = onlineCourseListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.courses };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getStudentOnlineCourseOutlineBrowser(
  slug: string,
): Promise<BrowserApiResult<StudentOnlineCourseOutline>> {
  try {
    const response = await browserFetch(`/students/me/online-courses/${slug}`);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar el curso.',
        ),
      };
    }
    const parsed = studentOnlineCourseOutlineSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getStudentOnlineLessonBrowser(
  slug: string,
  lessonId: string,
): Promise<BrowserApiResult<StudentOnlineLessonDetail>> {
  try {
    const response = await browserFetch(
      `/students/me/online-courses/${slug}/lessons/${lessonId}`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar la lección.',
        ),
      };
    }
    const parsed = studentOnlineLessonDetailSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateStudentOnlineLessonProgressBrowser(
  slug: string,
  lessonId: string,
  body: UpdateOnlineLessonProgressRequest,
): Promise<BrowserApiResult<OnlineLessonProgress>> {
  const validated = updateOnlineLessonProgressRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Estado de progreso inválido.',
    };
  }
  try {
    const response = await browserFetch(
      `/students/me/online-courses/${slug}/lessons/${lessonId}/progress`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos actualizar el progreso.',
        ),
      };
    }
    const parsed = onlineLessonProgressResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.progress };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function enrollFreeOnlineCourseBrowser(
  slug: string,
): Promise<BrowserApiResult<OnlineCourseAccess>> {
  try {
    const response = await browserFetch(
      `/students/me/online-courses/${slug}/enroll-free`,
      { method: 'POST' },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos inscribirte en el curso gratis.',
        ),
      };
    }
    const parsed = onlineCourseAccessResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.access };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getStudentOnlineLessonQuizBrowser(
  slug: string,
  lessonId: string,
): Promise<BrowserApiResult<OnlineQuizPublic | null>> {
  try {
    const response = await browserFetch(
      `/students/me/online-courses/${slug}/lessons/${lessonId}/quiz`,
    );
    if (response.status === 404) {
      return { ok: true, data: null };
    }
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos cargar el quiz.'),
      };
    }
    const parsed = studentOnlineQuizResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.quiz };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function submitStudentOnlineLessonQuizBrowser(
  slug: string,
  lessonId: string,
  body: SubmitOnlineQuizRequest,
): Promise<BrowserApiResult<OnlineQuizAttemptResult>> {
  const validated = submitOnlineQuizRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá tus respuestas e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch(
      `/students/me/online-courses/${slug}/lessons/${lessonId}/quiz/submit`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos enviar el quiz.',
        ),
      };
    }
    const parsed = onlineQuizAttemptResultSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function downloadStudentOnlineLessonAssetBrowser(
  assetId: string,
): Promise<BrowserApiResult<OnlineLessonAssetDownloadResponse>> {
  try {
    const response = await browserFetch(
      `/students/me/online-courses/assets/${assetId}/download`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos obtener el enlace de descarga.',
        ),
      };
    }
    const parsed = onlineLessonAssetDownloadResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function grantOnlineCourseAccessBrowser(
  courseId: string,
  body: { studentId: string; expiresAt?: string | null },
): Promise<BrowserApiResult<OnlineCourseAccess>> {
  const validated = grantOnlineCourseAccessRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Seleccioná un estudiante válido.',
    };
  }
  try {
    const response = await browserFetch(`/online-courses/${courseId}/access`, {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos conceder el acceso.',
        ),
      };
    }
    const parsed = z
      .object({ access: onlineCourseAccessSchema })
      .safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.access };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getOnlineQuizAdminBrowser(
  lessonId: string,
): Promise<BrowserApiResult<OnlineQuizAdmin | null>> {
  try {
    const response = await browserFetch(
      `/online-courses/lessons/${lessonId}/quiz`,
    );
    if (response.status === 404) {
      return { ok: true, data: null };
    }
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar el cuestionario.',
        ),
      };
    }
    const parsed = z
      .object({ quiz: onlineQuizAdminSchema })
      .safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.quiz };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function upsertOnlineQuizBrowser(
  lessonId: string,
  body: UpsertOnlineQuizRequest,
): Promise<BrowserApiResult<OnlineQuizAdmin>> {
  const validated = upsertOnlineQuizRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá el cuestionario (preguntas y opciones).',
    };
  }
  try {
    const response = await browserFetch(
      `/online-courses/lessons/${lessonId}/quiz`,
      {
        method: 'PUT',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      let apiMessage: string | undefined;
      try {
        const errBody = (await response.json()) as {
          error?: { message?: string };
        };
        apiMessage = errBody.error?.message;
      } catch {
        /* ignore */
      }
      return {
        ok: false,
        status: response.status,
        message:
          apiMessage ??
          genericError(
            response.status,
            'No pudimos guardar el cuestionario.',
          ),
      };
    }
    const parsed = z
      .object({ quiz: onlineQuizAdminSchema })
      .safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.quiz };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

// —— Student membership checkout (S11-MEM-05) ——

async function studentMembershipRequest<T>(
  path: string,
  init: RequestInit | undefined,
  parse: (json: unknown) => T | null,
  fallback: string,
  conflictMessage = 'Ya tenés una membresía en curso o un pago en proceso. Actualizá la página para ver su estado.',
): Promise<BrowserApiResult<T>> {
  try {
    const response = await browserFetch(path, init);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          response.status === 409
            ? conflictMessage
            : genericError(response.status, fallback),
      };
    }
    const data = parse(await response.json());
    if (data === null) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

/** Own subscription + access scope + open charge. STUDENT session only. */
export function getStudentMembershipBrowser(): Promise<
  BrowserApiResult<StudentMembershipResponse>
> {
  return studentMembershipRequest(
    '/students/me/membership',
    undefined,
    (json) => {
      const parsed = studentMembershipResponseSchema.safeParse(json);
      return parsed.success ? parsed.data : null;
    },
    'No pudimos cargar tu membresía.',
  );
}

/** AMP-05: private catalog of selectable teachers (FULL access). */
export async function listStudentTeachersBrowser(): Promise<
  BrowserApiResult<StudentTeacherCatalogResponse>
> {
  try {
    const response = await browserFetch('/students/me/teachers');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar el catálogo de profesores.',
        ),
      };
    }
    const parsed = studentTeacherCatalogResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

/** AMP-05: own assignment + sanitized teacher card. */
export async function getStudentOwnTeacherBrowser(): Promise<
  BrowserApiResult<StudentOwnTeacherResponse>
> {
  try {
    const response = await browserFetch('/students/me/teacher');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar tu profesor.',
        ),
      };
    }
    const parsed = studentOwnTeacherResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

/** AMP-05: student self-assigns / replaces 1:1 teacher. */
export async function selectStudentTeacherBrowser(
  teacherId: string,
): Promise<BrowserApiResult<TeacherAssignment>> {
  const validated = assignTeacherRequestSchema.safeParse({ teacherId });
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch('/students/me/teacher', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos asignar el profesor.',
        ),
      };
    }
    const parsed = teacherAssignmentResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.assignment };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

/** Creates (or resumes) the PENDING subscription + OPEN charge for a plan. */
export function checkoutMembershipBrowser(
  planId: string,
): Promise<BrowserApiResult<MembershipCheckoutResponse>> {
  return studentMembershipRequest(
    '/students/me/membership/checkout',
    { method: 'POST', body: JSON.stringify({ planId }) },
    (json) => {
      const parsed = membershipCheckoutResponseSchema.safeParse(json);
      return parsed.success ? parsed.data : null;
    },
    'No pudimos iniciar la contratación. Intentá de nuevo.',
  );
}

/** Starts the provider checkout for an owned membership charge. */
export function payMembershipChargeBrowser(
  chargeId: string,
): Promise<BrowserApiResult<StudentFinanceCheckoutResponse>> {
  return studentMembershipRequest(
    `/students/me/membership/charges/${encodeURIComponent(chargeId)}/pay`,
    { method: 'POST' },
    (json) => {
      const parsed = studentFinanceCheckoutResponseSchema.safeParse(json);
      return parsed.success ? parsed.data : null;
    },
    'No pudimos iniciar el pago. Intentá de nuevo.',
  );
}

// —— Membership transfer receipts (S11-MEM-05d) ——
// Membership-only mirror of the student finance submissions: the generic
// `/students/me/finance/**` hub is blocked for MEMBERSHIP_ONLY students.

const MEMBERSHIP_SUBMISSION_CONFLICT =
  'Este pago ya tiene un comprobante aprobado o el comprobante ya fue adjuntado. Actualizá la página para ver su estado.';

/** Own membership transfer submissions (optionally for one charge). */
export function listMembershipSubmissionsBrowser(
  chargeId?: string,
): Promise<BrowserApiResult<PaymentSubmission[]>> {
  const qs = chargeId ? `?chargeId=${encodeURIComponent(chargeId)}` : '';
  return studentMembershipRequest(
    `/students/me/membership/submissions${qs}`,
    undefined,
    (json) => {
      const parsed = paymentSubmissionListResponseSchema.safeParse(json);
      return parsed.success ? parsed.data.submissions : null;
    },
    'No pudimos cargar tus comprobantes.',
    MEMBERSHIP_SUBMISSION_CONFLICT,
  );
}

/** Reports a transfer for an OPEN membership charge. Grants no access. */
export function createMembershipSubmissionBrowser(
  body: CreateMembershipSubmissionRequest,
): Promise<BrowserApiResult<PaymentSubmission>> {
  return studentMembershipRequest(
    '/students/me/membership/submissions',
    { method: 'POST', body: JSON.stringify(body) },
    (json) => {
      const parsed = paymentSubmissionResponseSchema.safeParse(json);
      return parsed.success ? parsed.data.submission : null;
    },
    'No pudimos registrar tu transferencia. Intentá de nuevo.',
    MEMBERSHIP_SUBMISSION_CONFLICT,
  );
}

/**
 * Attaches the receipt file: presign → PUT to storage → complete.
 * Resolves `ok` only after the backend verified the stored object.
 */
export async function uploadMembershipReceiptBrowser(
  submissionId: string,
  file: File,
): Promise<BrowserApiResult<PaymentSubmission>> {
  const base = `/students/me/membership/submissions/${encodeURIComponent(submissionId)}/receipt`;
  const intent = await studentMembershipRequest(
    `${base}/upload`,
    {
      method: 'POST',
      body: JSON.stringify({
        mimeType: file.type,
        sizeBytes: file.size,
        originalFilename: file.name,
      }),
    },
    (json) => {
      const parsed = receiptUploadResponseSchema.safeParse(json);
      return parsed.success ? parsed.data : null;
    },
    'No pudimos preparar la subida del comprobante.',
    MEMBERSHIP_SUBMISSION_CONFLICT,
  );
  if (!intent.ok) return intent;

  try {
    const put = await fetch(intent.data.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    });
    if (!put.ok) {
      return {
        ok: false,
        status: put.status,
        message: 'No pudimos subir el archivo. Intentá de nuevo.',
      };
    }
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos subir el archivo. Revisá tu conexión e intentá de nuevo.',
    };
  }

  return studentMembershipRequest(
    `${base}/complete`,
    { method: 'POST' },
    (json) => {
      const parsed = paymentSubmissionResponseSchema.safeParse(json);
      return parsed.success ? parsed.data.submission : null;
    },
    'No pudimos confirmar el comprobante. Intentá de nuevo.',
    MEMBERSHIP_SUBMISSION_CONFLICT,
  );
}

// —— Blabla2Go offer (admin + public landing, DECISIONS #67) ——

function blabla2goError(status: number, fallback: string): string {
  if (status === 401) return 'Tenés que iniciar sesión.';
  if (status === 403) return 'No tenés permiso para editar Blabla2Go.';
  if (status === 400) return 'Revisá los campos: hay datos inválidos.';
  return fallback;
}

export async function getPublicBlabla2goBrowser(): Promise<
  BrowserApiResult<PublicBlabla2goOffer>
> {
  try {
    const response = await browserFetch('/public/blabla2go');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: blabla2goError(
          response.status,
          'No pudimos cargar Blabla2Go.',
        ),
      };
    }
    const parsed = publicBlabla2goOfferResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.offer };
  } catch {
    return {
      ok: false,
      status: 0,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function getBlabla2goOfferBrowser(): Promise<
  BrowserApiResult<Blabla2goOffer>
> {
  try {
    const response = await browserFetch('/blabla2go/offer');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: blabla2goError(
          response.status,
          'No pudimos cargar la oferta Blabla2Go.',
        ),
      };
    }
    const parsed = blabla2goOfferResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.offer };
  } catch {
    return {
      ok: false,
      status: 0,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateBlabla2goOfferBrowser(
  body: UpdateBlabla2goOfferRequest,
): Promise<BrowserApiResult<Blabla2goOffer>> {
  const validated = updateBlabla2goOfferRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los campos: hay datos inválidos.',
    };
  }
  try {
    const response = await browserFetch('/blabla2go/offer', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: blabla2goError(
          response.status,
          'No pudimos guardar los cambios.',
        ),
      };
    }
    const parsed = blabla2goOfferResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.offer };
  } catch {
    return {
      ok: false,
      status: 0,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

/** AMP-06: student private-class offer catalog. */
export async function listStudentPrivateClassOffersBrowser(): Promise<
  BrowserApiResult<TeacherPrivateOffer[]>
> {
  try {
    const response = await browserFetch('/students/me/private-class-offers');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar las clases privadas.',
        ),
      };
    }
    const parsed = teacherPrivateOfferListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.offers };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listPrivateClassSlotsBrowser(
  offerId: string,
  fromIso: string,
  toIso: string,
): Promise<BrowserApiResult<PrivateClassSlot[]>> {
  try {
    const qs = new URLSearchParams({ from: fromIso, to: toIso });
    const response = await browserFetch(
      `/students/me/private-class-offers/${offerId}/slots?${qs}`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar la disponibilidad.',
        ),
      };
    }
    const parsed = privateClassSlotListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.slots };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createPrivateClassBookingBrowser(input: {
  offerId: string;
  startsAt: string;
}): Promise<BrowserApiResult<PrivateClassBooking>> {
  const validated = createPrivateClassBookingRequestSchema.safeParse(input);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá la oferta y el horario e intentá de nuevo.',
    };
  }
  try {
    const response = await browserFetch('/students/me/private-class-bookings', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos crear la reserva.'),
      };
    }
    const parsed = privateClassBookingResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.booking };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function uploadTeacherAvatarBrowser(
  teacherId: string,
  file: File,
): Promise<BrowserApiResult<Teacher>> {
  const body = {
    mimeType: file.type,
    sizeBytes: file.size,
    originalFilename: file.name,
  };
  const validated = createTeacherAvatarUploadRequestSchema.safeParse(body);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Usá una imagen JPEG, PNG o WebP de hasta 2 MB.',
    };
  }
  try {
    const intent = await browserFetch(`/teachers/${teacherId}/avatar/upload`, {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!intent.ok) {
      return {
        ok: false,
        status: intent.status,
        message: genericError(intent.status, 'No pudimos iniciar el upload.'),
      };
    }
    const upload = teacherAvatarUploadResponseSchema.safeParse(
      await intent.json(),
    );
    if (!upload.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    const put = await fetch(upload.data.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    });
    if (!put.ok) {
      return {
        ok: false,
        status: put.status,
        message: 'No pudimos subir la imagen al almacenamiento.',
      };
    }
    const complete = await browserFetch(
      `/teachers/${teacherId}/avatar/complete`,
      { method: 'POST', body: '{}' },
    );
    if (!complete.ok) {
      return {
        ok: false,
        status: complete.status,
        message: genericError(complete.status, 'No pudimos confirmar el avatar.'),
      };
    }
    const parsed = teacherResponseSchema.safeParse(await complete.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.teacher };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function clearTeacherAvatarBrowser(
  teacherId: string,
): Promise<BrowserApiResult<Teacher>> {
  try {
    const response = await browserFetch(`/teachers/${teacherId}/avatar`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(response.status, 'No pudimos quitar el avatar.'),
      };
    }
    const parsed = teacherResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.teacher };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createTeacherAvailabilityWindowBrowser(
  teacherId: string,
  input: {
    dayOfWeek: number;
    startMinute: number;
    endMinute: number;
    timezone?: string;
  },
): Promise<BrowserApiResult<TeacherAvailabilityWindow>> {
  const validated =
    createTeacherAvailabilityWindowRequestSchema.safeParse(input);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá el día y el horario.',
    };
  }
  try {
    const response = await browserFetch(
      `/teachers/${teacherId}/availability-windows`,
      {
        method: 'POST',
        body: JSON.stringify(validated.data),
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos guardar la disponibilidad.',
        ),
      };
    }
    const json = (await response.json()) as {
      window?: TeacherAvailabilityWindow;
    };
    if (!json.window) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: json.window };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listTeacherAvailabilityWindowsBrowser(
  teacherId: string,
): Promise<BrowserApiResult<TeacherAvailabilityWindow[]>> {
  try {
    const response = await browserFetch(
      `/teachers/${teacherId}/availability-windows`,
    );
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar la disponibilidad.',
        ),
      };
    }
    const parsed = teacherAvailabilityWindowListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.windows };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function listAdminPrivateClassOffersBrowser(): Promise<
  BrowserApiResult<TeacherPrivateOffer[]>
> {
  try {
    const response = await browserFetch('/private-class-offers');
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos cargar las ofertas privadas.',
        ),
      };
    }
    const parsed = teacherPrivateOfferListResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.offers };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function createTeacherPrivateOfferBrowser(input: {
  teacherId: string;
  courseId: string;
  title: string;
  description?: string | null;
  isActive?: boolean;
}): Promise<BrowserApiResult<TeacherPrivateOffer>> {
  const validated = createTeacherPrivateOfferRequestSchema.safeParse(input);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá el curso y el título de la oferta.',
    };
  }
  try {
    const response = await browserFetch('/private-class-offers', {
      method: 'POST',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos publicar la oferta.',
        ),
      };
    }
    const parsed = teacherPrivateOfferResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.offer };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function updateTeacherPrivateOfferBrowser(
  offerId: string,
  input: { title?: string; description?: string | null; isActive?: boolean },
): Promise<BrowserApiResult<TeacherPrivateOffer>> {
  const validated = updateTeacherPrivateOfferRequestSchema.safeParse(input);
  if (!validated.success) {
    return {
      ok: false,
      status: 400,
      message: 'Revisá los datos de la oferta.',
    };
  }
  try {
    const response = await browserFetch(`/private-class-offers/${offerId}`, {
      method: 'PATCH',
      body: JSON.stringify(validated.data),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: genericError(
          response.status,
          'No pudimos actualizar la oferta.',
        ),
      };
    }
    const parsed = teacherPrivateOfferResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      return {
        ok: false,
        status: 500,
        message: 'Respuesta inválida del servidor.',
      };
    }
    return { ok: true, data: parsed.data.offer };
  } catch {
    return {
      ok: false,
      status: 503,
      message: 'No pudimos conectar con el servidor.',
    };
  }
}

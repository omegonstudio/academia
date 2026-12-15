import { openApiComponents } from './components.js';
import { buildOpenApiPaths } from './paths.js';

export interface OpenApiDocument {
  openapi: '3.0.3';
  info: {
    title: string;
    version: string;
    description: string;
  };
  servers: Array<{ url: string; description: string }>;
  tags: Array<{ name: string; description: string }>;
  paths: ReturnType<typeof buildOpenApiPaths>;
  components: typeof openApiComponents;
}

/**
 * Academia API OpenAPI 3 document.
 *
 * Schemas are derived from `@academia/shared` Zod contracts via `z.toJSONSchema`
 * (OpenAPI 3.0 target). Paths describe the Express routes that exist today.
 *
 * No secrets, env values, or live credentials appear in this document.
 */
export function buildOpenApiDocument(): OpenApiDocument {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Academia API',
      version: '0.6.0',
      description: [
        'HTTP API for Omegon Academia.',
        '',
        '## Authentication',
        'Session cookie `academia_session` (HttpOnly), set by `POST /auth/login`.',
        'There is no Bearer/JWT surface. Prefer calling the API through the Next.js',
        'rewrite (`/api/*`) so the browser keeps same-origin cookies for Swagger Try it out.',
        '',
        '## Authorization',
        'Server-side `requirePermission` + ownership rules are authoritative.',
        'Roles: SUPER_ADMIN, DIRECTOR, ADMINISTRATIVE, TEACHER, STUDENT.',
        'SUPER_ADMIN/DIRECTOR bypass permission grants; ADMINISTRATIVE depends on grants;',
        'TEACHER/STUDENT use ownership where documented.',
        '',
        '## Materials',
        'Course or ClassSession teaching materials (FILE via private object storage,',
        'LINK as https-only). Soft-delete uses `materials.update`. Students see READY',
        'materials they are entitled to; teachers manage via Group ownership.',
        '',
        '## Finance',
        'Charges, payments, refunds, revenue allocations, and teacher settlements.',
        '**Freeze:** on `Payment.status → SUCCEEDED`, an immutable `RevenueAllocation`',
        'is created with frozen `academyPercentage` and amounts; later settings changes',
        'do not rewrite frozen rows. **MANUAL** payments may be marked SUCCEEDED via',
        '`POST /finance/payments/{id}/succeed`; Mercado Pago / Stripe use webhooks.',
        'Webhook endpoints accept no session cookie; **signature verification runs',
        'when provider webhook secrets are set** (otherwise stub-friendly). Settlement',
        'status is `OPEN` → `MARKED_PAID` (domain has no `OWED`).',
        '',
        '## Online courses (async LMS)',
        'Separate from live Course/Group/ClassSession. Public catalogue, admin CRUD,',
        'student free enroll + progress. Paid self-serve checkout is post-MVP.',
        '',
        '## Academy timezone',
        'Civil dates for calendar/generate use `ACADEMY_TIMEZONE` (IANA; default',
        '`America/Argentina/Buenos_Aires`). Not per-user.',
      ].join('\n'),
    },
    servers: [
      {
        url: '/api',
        description:
          'Browser via Next.js rewrite (use with Swagger at /api/docs + session cookie)',
      },
      {
        url: '/',
        description: 'Direct API (Insomnia/curl against API_PORT)',
      },
    ],
    tags: [
      { name: 'Infrastructure', description: 'Health and ops probes' },
      { name: 'Auth', description: 'Session login/logout' },
      { name: 'Users', description: 'Role user provisioning' },
      { name: 'Permissions', description: 'Catalog and ADMINISTRATIVE grants' },
      { name: 'Students', description: 'Student academic profiles' },
      {
        name: 'StudentHub',
        description: 'Self-scoped Student Hub (/students/me*)',
      },
      { name: 'Teachers', description: 'Teacher academic profiles' },
      {
        name: 'TeacherHub',
        description: 'Self-scoped Teacher Hub (/teachers/me*)',
      },
      { name: 'Assignments', description: 'Student → Teacher current link' },
      { name: 'Courses', description: 'Courses (courseType + serviceType)' },
      { name: 'Groups', description: 'Groups, teacher link, enrollment capacity' },
      { name: 'Enrollment', description: 'Group membership (max 15 active)' },
      { name: 'Schedule', description: 'Weekly ScheduleOption catalog' },
      { name: 'Classes', description: 'ClassSession CRUD, generate, calendar' },
      { name: 'Attendance', description: 'PRESENT / ABSENT per enrolled student' },
      { name: 'Notes', description: 'Class session text notes' },
      {
        name: 'Materials',
        description:
          'FILE/LINK materials scoped to a Course or ClassSession (XOR)',
      },
      {
        name: 'Finance',
        description:
          'Settings, charges, payments, refunds, allocations, settlements, provider webhooks',
      },
      {
        name: 'Membership',
        description:
          'Nivel Plata plan catalog (S11-MEM-02): admin-managed prices, student catalog',
      },
      {
        name: 'OnlineCourses',
        description:
          'Async LMS: admin CRUD, public catalogue, student enroll/progress',
      },
    ],
    paths: buildOpenApiPaths(),
    components: openApiComponents,
  };
}

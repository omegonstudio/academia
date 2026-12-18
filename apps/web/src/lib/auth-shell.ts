import type { AccessScope, Role } from '@academia/shared';
import {
  canManageAdministrativePermissionsUi,
  canProvisionAdministrativeUi,
} from './stage1-identity';

export type ShellNavLink = {
  label: string;
  href: string;
};

export type ShellNavSection = {
  title: string;
  links: readonly ShellNavLink[];
};

const STUDENT_LINKS: readonly ShellNavLink[] = [
  { label: 'Inicio', href: '/dashboard/student' },
  { label: 'Mis clases', href: '/dashboard/student/classes' },
  { label: 'Cursos online', href: '/dashboard/student/courses' },
  { label: 'Materiales', href: '/dashboard/student/materials' },
  { label: 'Asistencia', href: '/dashboard/student/attendance' },
  { label: 'Finanzas', href: '/dashboard/student/finance' },
  { label: 'Mi membresía', href: '/dashboard/membership' },
  { label: 'Clases privadas', href: '/dashboard/student/clases-privadas' },
  { label: 'Configuración', href: '/dashboard/settings' },
];

/** Limited shell for commercially lapsed students (S11-MEM-04, #66). */
const STUDENT_MEMBERSHIP_ONLY_LINKS: readonly ShellNavLink[] = [
  { label: 'Mi membresía', href: '/dashboard/membership' },
  { label: 'Configuración', href: '/dashboard/settings' },
];

/** Where MEMBERSHIP_ONLY students land when they hit a paused route. */
export const MEMBERSHIP_ONLY_HOME = '/dashboard/membership';

/** Visible copy for the paused-access notice (also announced via role="alert"). */
export const ACADEMIC_ACCESS_PAUSED_TITLE = 'Acceso académico pausado';
export const ACADEMIC_ACCESS_PAUSED_MESSAGE =
  'Tu acceso académico está pausado. Mientras tanto podés ver los planes de membresía y gestionar tu cuenta. Elegí un plan para reactivar tus clases y materiales.';

/** True for a STUDENT session restricted to membership + settings. */
export function isMembershipOnlyStudent(user: {
  role: Role;
  accessScope?: AccessScope;
}): boolean {
  return user.role === 'STUDENT' && user.accessScope === 'MEMBERSHIP_ONLY';
}

/**
 * Dashboard paths a MEMBERSHIP_ONLY student may render. Everything else
 * redirects to the membership page. The API enforces the same boundary.
 */
export function isMembershipOnlyPathAllowed(pathname: string): boolean {
  return (
    pathname === '/dashboard/membership' ||
    pathname.startsWith('/dashboard/membership/') ||
    pathname === '/dashboard/settings' ||
    pathname.startsWith('/dashboard/settings/')
  );
}

const TEACHER_LINKS: readonly ShellNavLink[] = [
  { label: 'Inicio', href: '/dashboard/teacher' },
  { label: 'Mis clases', href: '/dashboard/teacher/classes' },
  { label: 'Mis alumnos', href: '/dashboard/teacher/students' },
  { label: 'Materiales', href: '/dashboard/teacher/materials' },
  { label: 'Asistencia', href: '/dashboard/teacher/attendance' },
  { label: 'Earnings', href: '/dashboard/teacher/earnings' },
  { label: 'Configuración', href: '/dashboard/settings' },
];

const ACADEMIA_LINKS: readonly ShellNavLink[] = [
  { label: 'Inicio', href: '/dashboard' },
  { label: 'Estudiantes', href: '/dashboard/students' },
  { label: 'Profesores', href: '/dashboard/teachers' },
  { label: 'Asignaciones', href: '/dashboard/assignments' },
  { label: 'Cursos', href: '/dashboard/courses' },
  { label: 'Cursos online', href: '/dashboard/online-courses' },
  { label: 'Grupos', href: '/dashboard/groups' },
  { label: 'Membresía', href: '/dashboard/membership' },
  { label: 'Blabla2Go', href: '/dashboard/blabla2go' },
];

const CLASS_LINKS: readonly ShellNavLink[] = [
  { label: 'Clases', href: '/dashboard/classes' },
  { label: 'Calendario', href: '/dashboard/calendar' },
];

const FINANCE_LINKS: readonly ShellNavLink[] = [
  { label: 'Finanzas', href: '/dashboard/finance' },
];

/** Mailchimp-lite + blog admin (DECISIONS #72). SUPER_ADMIN / DIRECTOR only. */
const MARKETING_LINKS: readonly ShellNavLink[] = [
  { label: 'Contactos', href: '/dashboard/marketing/contacts' },
  { label: 'Campañas', href: '/dashboard/marketing/campaigns' },
  { label: 'Blog', href: '/dashboard/marketing/blog' },
];

/** True when the shell should show Marketing nav (API still enforces). */
export function canAccessMarketingUi(role: Role): boolean {
  return role === 'SUPER_ADMIN' || role === 'DIRECTOR';
}

/**
 * Sidebar sections for the authenticated shell.
 * STUDENT gets a self-scoped hub; other roles keep operational nav.
 * API remains the authority for authorization.
 */
export function dashboardNavSections(
  role: Role,
  accessScope: AccessScope = 'FULL',
): ShellNavSection[] {
  if (role === 'STUDENT') {
    return [
      {
        title: 'Mi espacio',
        links:
          accessScope === 'MEMBERSHIP_ONLY'
            ? STUDENT_MEMBERSHIP_ONLY_LINKS
            : STUDENT_LINKS,
      },
    ];
  }

  if (role === 'TEACHER') {
    return [{ title: 'Mi espacio', links: TEACHER_LINKS }];
  }

  const sections: ShellNavSection[] = [
    { title: 'Academia', links: ACADEMIA_LINKS },
    { title: 'Clases', links: CLASS_LINKS },
    { title: 'Finanzas', links: FINANCE_LINKS },
  ];

  if (canAccessMarketingUi(role)) {
    sections.push({ title: 'Marketing', links: MARKETING_LINKS });
  }

  const adminLinks: ShellNavLink[] = [];
  if (canManageAdministrativePermissionsUi(role)) {
    adminLinks.push({ label: 'Permisos', href: '/dashboard/permissions' });
  }
  if (canProvisionAdministrativeUi(role)) {
    adminLinks.push({
      label: 'Administrativos',
      href: '/dashboard/administratives',
    });
  }
  adminLinks.push({ label: 'Configuración', href: '/dashboard/settings' });

  sections.push({ title: 'Administración', links: adminLinks });
  return sections;
}

/** Safe login error copy — never reveals whether the email exists. */
export function loginErrorMessage(status: number): string {
  if (status === 429) {
    return 'Demasiados intentos. Esperá unos minutos e intentá de nuevo.';
  }
  return 'El correo o la contraseña no son correctos.';
}

/** Initials for the avatar chip from session name or email. */
export function sessionInitials(user: {
  name: string | null;
  email: string;
}): string {
  const fromName = user.name
    ?.trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  if (fromName && fromName.length > 0) return fromName;
  return user.email.slice(0, 2).toUpperCase();
}

export function sessionDisplayName(user: {
  name: string | null;
  email: string;
}): string {
  const trimmed = user.name?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : user.email;
}

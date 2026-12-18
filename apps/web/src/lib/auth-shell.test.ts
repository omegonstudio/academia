import { ROLES } from '@academia/shared';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  dashboardNavSections,
  isMembershipOnlyPathAllowed,
  isMembershipOnlyStudent,
  MEMBERSHIP_ONLY_HOME,
  loginErrorMessage,
  sessionDisplayName,
  sessionInitials,
} from './auth-shell.js';

describe('loginErrorMessage', () => {
  it('uses a generic message for invalid credentials', () => {
    expect(loginErrorMessage(401)).toMatch(/correo|contraseña/i);
    expect(loginErrorMessage(401)).not.toMatch(/no existe|email no/i);
  });

  it('handles rate limits without technical jargon', () => {
    const message = loginErrorMessage(429);
    expect(message).toMatch(/intentos|minutos/i);
    expect(message).not.toMatch(/429|rate|throttle/i);
  });
});

describe('dashboardNavSections', () => {
  it('gives STUDENT a self-scoped hub without admin finance links', () => {
    const hrefs = dashboardNavSections('STUDENT')
      .flatMap((section) => section.links)
      .map((link) => link.href);
    expect(hrefs).toEqual([
      '/dashboard/student',
      '/dashboard/student/classes',
      '/dashboard/student/courses',
      '/dashboard/student/materials',
      '/dashboard/student/attendance',
      '/dashboard/student/finance',
      '/dashboard/membership',
      '/dashboard/student/clases-privadas',
      '/dashboard/settings',
    ]);
    expect(
      dashboardNavSections('STUDENT')
        .flatMap((section) => section.links)
        .find((link) => link.href === '/dashboard/membership')?.label,
    ).toBe('Mi membresía');
    expect(hrefs).not.toContain('/dashboard/finance');
    expect(hrefs).not.toContain('/dashboard/students');
  });

  it('limits MEMBERSHIP_ONLY students to Mi membresía + Configuración', () => {
    const links = dashboardNavSections('STUDENT', 'MEMBERSHIP_ONLY').flatMap(
      (section) => section.links,
    );
    expect(links.map((link) => link.href)).toEqual([
      '/dashboard/membership',
      '/dashboard/settings',
    ]);
    expect(links.map((link) => link.label)).toEqual([
      'Mi membresía',
      'Configuración',
    ]);
  });

  it('keeps the full student hub for FULL scope and ignores scope for staff', () => {
    expect(
      dashboardNavSections('STUDENT', 'FULL').flatMap((s) => s.links),
    ).toHaveLength(9);
    expect(
      dashboardNavSections('DIRECTOR', 'MEMBERSHIP_ONLY').flatMap(
        (s) => s.links,
      ).length,
    ).toBe(dashboardNavSections('DIRECTOR').flatMap((s) => s.links).length);
  });

  it('gives TEACHER a self-scoped hub without admin finance or membership', () => {
    const hrefs = dashboardNavSections('TEACHER')
      .flatMap((section) => section.links)
      .map((link) => link.href);
    expect(hrefs).toEqual([
      '/dashboard/teacher',
      '/dashboard/teacher/classes',
      '/dashboard/teacher/students',
      '/dashboard/teacher/materials',
      '/dashboard/teacher/attendance',
      '/dashboard/teacher/earnings',
      '/dashboard/settings',
    ]);
    expect(hrefs).not.toContain('/dashboard/finance');
    expect(hrefs).not.toContain('/dashboard/students');
    expect(hrefs).not.toContain('/dashboard/membership');
  });

  it('shows Permisos and Administrativos for SUPER_ADMIN and DIRECTOR', () => {
    for (const role of ['SUPER_ADMIN', 'DIRECTOR'] as const) {
      const hrefs = dashboardNavSections(role)
        .flatMap((section) => section.links)
        .map((link) => link.href);
      expect(hrefs).toContain('/dashboard/permissions');
      expect(hrefs).toContain('/dashboard/administratives');
      expect(hrefs).toContain('/dashboard/settings');
    }
  });

  it('includes Finanzas, Membresía and Blabla2Go for staff roles except self-scoped hubs', () => {
    for (const role of ROLES) {
      if (role === 'STUDENT' || role === 'TEACHER') continue;
      const links = dashboardNavSections(role).flatMap((section) => section.links);
      const hrefs = links.map((link) => link.href);
      expect(hrefs).toContain('/dashboard/finance');
      expect(hrefs).toContain('/dashboard/membership');
      expect(hrefs).toContain('/dashboard/blabla2go');
      expect(
        links.find((link) => link.href === '/dashboard/membership')?.label,
      ).toBe('Membresía');
      expect(
        links.find((link) => link.href === '/dashboard/blabla2go')?.label,
      ).toBe('Blabla2Go');
      const membershipIdx = hrefs.indexOf('/dashboard/membership');
      const blablaIdx = hrefs.indexOf('/dashboard/blabla2go');
      expect(blablaIdx).toBeGreaterThan(membershipIdx);
    }
  });

  it('hides Permisos and Administrativos for non-director staff', () => {
    for (const role of ROLES) {
      if (
        role === 'SUPER_ADMIN' ||
        role === 'DIRECTOR' ||
        role === 'STUDENT' ||
        role === 'TEACHER'
      ) {
        continue;
      }
      const hrefs = dashboardNavSections(role)
        .flatMap((section) => section.links)
        .map((link) => link.href);
      expect(hrefs).not.toContain('/dashboard/permissions');
      expect(hrefs).not.toContain('/dashboard/administratives');
      expect(hrefs).toContain('/dashboard/settings');
      expect(hrefs).toContain('/dashboard');
    }
  });
});

describe('MEMBERSHIP_ONLY shell guards', () => {
  it('detects only MEMBERSHIP_ONLY students', () => {
    expect(
      isMembershipOnlyStudent({ role: 'STUDENT', accessScope: 'MEMBERSHIP_ONLY' }),
    ).toBe(true);
    expect(isMembershipOnlyStudent({ role: 'STUDENT', accessScope: 'FULL' })).toBe(
      false,
    );
    expect(
      isMembershipOnlyStudent({ role: 'DIRECTOR', accessScope: 'MEMBERSHIP_ONLY' }),
    ).toBe(false);
  });

  it('allows membership + settings and redirects everything else', () => {
    expect(MEMBERSHIP_ONLY_HOME).toBe('/dashboard/membership');
    expect(isMembershipOnlyPathAllowed('/dashboard/membership')).toBe(true);
    expect(isMembershipOnlyPathAllowed('/dashboard/settings')).toBe(true);
    for (const path of [
      '/dashboard',
      '/dashboard/student',
      '/dashboard/student/classes',
      '/dashboard/student/materials',
      '/dashboard/student/finance',
      '/dashboard/membershipx',
    ]) {
      expect(isMembershipOnlyPathAllowed(path), path).toBe(false);
    }
  });
});

describe('session display helpers', () => {
  it('prefers name when present', () => {
    expect(
      sessionDisplayName({ name: 'Ana Pérez', email: 'ana@example.com' }),
    ).toBe('Ana Pérez');
    expect(
      sessionInitials({ name: 'Ana Pérez', email: 'ana@example.com' }),
    ).toBe('AP');
  });

  it('falls back to email when name is missing', () => {
    expect(sessionDisplayName({ name: null, email: 'director@example.com' })).toBe(
      'director@example.com',
    );
    expect(sessionInitials({ name: null, email: 'director@example.com' })).toBe(
      'DI',
    );
  });
});

describe('DEV bypass absence', () => {
  it('does not ship a DEV auth bypass in auth-shell', () => {
    const source = readFileSync(
      join(process.cwd(), 'src/lib/auth-shell.ts'),
      'utf8',
    );
    expect(source).not.toMatch(/DEV_AUTH|bypass|fakeSession/i);
  });
});

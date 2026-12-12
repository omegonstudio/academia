import { describe, expect, it } from 'vitest';
import {
  isAcademicAccessBlocked,
  isMembershipOnlyAllowedPath,
} from './access-scope.js';

describe('isMembershipOnlyAllowedPath', () => {
  it.each([
    '/auth/me',
    '/auth/logout',
    '/auth/me/timezone',
    '/auth/password/change',
    '/membership/catalog',
    '/membership/catalog?x=1',
    '/students/me/membership',
    '/students/me/membership/checkout',
    '/notifications',
    '/notifications/abc/read',
  ])('allows %s', (path) => {
    expect(isMembershipOnlyAllowedPath(path)).toBe(true);
  });

  it.each([
    '/students/me',
    '/students/me/materials',
    '/students/me/attendance',
    '/students/me/finance',
    '/students/me/finance/charges/x/pay',
    '/membership/plans',
    '/classes',
    '/student/online-courses',
    '/Students/Me/Materials',
    '/authx/me',
  ])('blocks %s', (path) => {
    expect(isMembershipOnlyAllowedPath(path)).toBe(false);
  });
});

describe('isAcademicAccessBlocked', () => {
  it('only blocks MEMBERSHIP_ONLY students', () => {
    expect(
      isAcademicAccessBlocked(
        { role: 'STUDENT', accessScope: 'MEMBERSHIP_ONLY' },
        '/classes',
      ),
    ).toBe(true);
    expect(
      isAcademicAccessBlocked(
        { role: 'STUDENT', accessScope: 'FULL' },
        '/classes',
      ),
    ).toBe(false);
    // Defence in depth: staff are never blocked even with a stray scope.
    expect(
      isAcademicAccessBlocked(
        { role: 'DIRECTOR', accessScope: 'MEMBERSHIP_ONLY' },
        '/classes',
      ),
    ).toBe(false);
  });
});

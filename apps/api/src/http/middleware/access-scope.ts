import type { SessionUser } from '@academia/shared';

/**
 * Paths a MEMBERSHIP_ONLY student may still reach (S11-MEM-04, DECISIONS #66).
 *
 * Everything else behind `authenticate` is treated as academic/commercial-hub
 * surface and answered with 403 `ACADEMIC_ACCESS_PAUSED`. Keeping this a
 * single allowlist (instead of per-route checks) means new academic routes are
 * blocked by default.
 */
const ALLOWED_EXACT: readonly string[] = [
  '/membership/catalog',
  // Self-scoped notifications bell (only touches the caller's own rows).
  '/notifications',
];

const ALLOWED_PREFIXES: readonly string[] = [
  // me / logout / timezone / password change.
  '/auth/',
  '/notifications/',
  // Own membership state, checkout and membership-charge pay (MEM-05).
  '/students/me/membership',
];

/** Normalises `/a//b/` → `/a/b` without touching the query string. */
function normalizePath(path: string): string {
  const withoutQuery = path.split('?')[0] ?? '';
  const collapsed = withoutQuery.replace(/\/{2,}/g, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : collapsed;
}

export function isMembershipOnlyAllowedPath(path: string): boolean {
  const normalized = normalizePath(path);
  if (ALLOWED_EXACT.includes(normalized)) return true;
  return ALLOWED_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

/** True when this session must be stopped before reaching an academic route. */
export function isAcademicAccessBlocked(
  user: Pick<SessionUser, 'role' | 'accessScope'>,
  path: string,
): boolean {
  if (user.role !== 'STUDENT') return false;
  if (user.accessScope !== 'MEMBERSHIP_ONLY') return false;
  return !isMembershipOnlyAllowedPath(path);
}

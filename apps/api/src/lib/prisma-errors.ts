/** Prisma Restrict / FK violations when a hard delete still has dependents. */
export function isPrismaForeignKeyError(error: unknown): boolean {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  return code === 'P2003' || code === 'P2014';
}

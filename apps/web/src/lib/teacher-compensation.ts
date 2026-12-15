import {
  FROZEN_ACADEMY_PERCENTAGES,
  type FrozenAcademyPercentage,
} from '@academia/shared'

/** Select options for per-teacher academy % override (#55). */
export function teacherOverridePercentageOptions(): readonly FrozenAcademyPercentage[] {
  return FROZEN_ACADEMY_PERCENTAGES
}

export function formatSplitPair(academyPercentage: number): string {
  return `Academia ${academyPercentage}% / Profesor ${100 - academyPercentage}%`
}

/** Form value: empty string = use academy global (null override). */
export function overrideSelectValue(
  override: FrozenAcademyPercentage | null | undefined,
): string {
  return override === null || override === undefined ? '' : String(override)
}

export function parseOverrideSelectValue(
  raw: string,
): FrozenAcademyPercentage | null {
  if (raw === '') return null
  const n = Number(raw)
  if ((FROZEN_ACADEMY_PERCENTAGES as readonly number[]).includes(n)) {
    return n as FrozenAcademyPercentage
  }
  return null
}

import { z } from 'zod';
import {
  financeCurrencySchema,
  moneyMinorToString,
  nonNegativeMoneyMinorStringSchema,
  parseMoneyMinor,
} from './finance.js';

const namePartSchema = z.string().trim().min(1).max(80);

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));

export const administrativeSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  email: z.string().email(),
  firstName: namePartSchema,
  lastName: namePartSchema,
  /** null when no HR salary is configured. */
  salaryAmountMinor: nonNegativeMoneyMinorStringSchema.nullable(),
  salaryCurrency: financeCurrencySchema.nullable(),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Administrative = z.infer<typeof administrativeSchema>;

export const administrativeListResponseSchema = z.object({
  administratives: z.array(administrativeSchema),
});

export type AdministrativeListResponse = z.infer<
  typeof administrativeListResponseSchema
>;

export const administrativeResponseSchema = z.object({
  administrative: administrativeSchema,
});

export type AdministrativeResponse = z.infer<
  typeof administrativeResponseSchema
>;

const salaryPairRefine = <
  T extends {
    salaryAmountMinor?: string | null | undefined;
    salaryCurrency?: string | null | undefined;
  },
>(
  value: T,
): boolean => {
  const hasAmount =
    value.salaryAmountMinor !== undefined && value.salaryAmountMinor !== null;
  const hasCurrency =
    value.salaryCurrency !== undefined && value.salaryCurrency !== null;
  return hasAmount === hasCurrency;
};

/**
 * Provision ADMINISTRATIVE + optional HR salary (#55).
 * firstName/lastName preferred; falls back to splitting `name`.
 */
export const createAdministrativeRequestSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(12).max(256),
    name: z.string().trim().min(1).max(120).optional(),
    firstName: namePartSchema.optional(),
    lastName: namePartSchema.optional(),
    salaryAmountMinor: nonNegativeMoneyMinorStringSchema.nullable().optional(),
    salaryCurrency: financeCurrencySchema.nullable().optional(),
  })
  .refine(salaryPairRefine, {
    message:
      'salaryAmountMinor and salaryCurrency must both be set or both be null.',
  });

export type CreateAdministrativeRequest = z.infer<
  typeof createAdministrativeRequestSchema
>;

export const updateAdministrativeRequestSchema = z
  .object({
    firstName: namePartSchema.optional(),
    lastName: namePartSchema.optional(),
    isActive: z.boolean().optional(),
    /** Explicit null clears salary. */
    salaryAmountMinor: nonNegativeMoneyMinorStringSchema.nullable().optional(),
    salaryCurrency: financeCurrencySchema.nullable().optional(),
  })
  .refine(salaryPairRefine, {
    message:
      'salaryAmountMinor and salaryCurrency must both be set or both be null.',
  })
  .refine(
    (value) =>
      value.firstName !== undefined ||
      value.lastName !== undefined ||
      value.isActive !== undefined ||
      value.salaryAmountMinor !== undefined ||
      value.salaryCurrency !== undefined,
    { message: 'At least one field is required.' },
  );

export type UpdateAdministrativeRequest = z.infer<
  typeof updateAdministrativeRequestSchema
>;

export function splitDisplayName(name: string | null | undefined): {
  firstName: string;
  lastName: string;
} {
  const trimmed = name?.trim() ?? '';
  if (!trimmed) {
    return { firstName: 'Administrativo', lastName: '—' };
  }
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    return { firstName: parts[0]!, lastName: '—' };
  }
  return {
    firstName: parts[0]!,
    lastName: parts.slice(1).join(' '),
  };
}

export function salaryMinorToDto(
  value: bigint | null,
): string | null {
  return value === null ? null : moneyMinorToString(value);
}

export function parseOptionalSalaryMinor(
  raw: string | null | undefined,
): bigint | null {
  if (raw === undefined || raw === null) return null;
  return parseMoneyMinor(raw);
}

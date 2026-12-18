import { z } from 'zod';

/**
 * Marketing Mailchimp-lite + public blog (DECISIONS #72).
 *
 * Contacts, campaigns and blog posts share `MarketingTag`. Campaign email
 * delivery uses Resend independently of the transactional Notification
 * publisher. Admin mutations are SUPER_ADMIN / DIRECTOR only.
 */

export const MARKETING_CONTACT_STATUSES = [
  'SUBSCRIBED',
  'UNSUBSCRIBED',
] as const;
export type MarketingContactStatus =
  (typeof MARKETING_CONTACT_STATUSES)[number];
export const marketingContactStatusSchema = z.enum(MARKETING_CONTACT_STATUSES);

export const MARKETING_CAMPAIGN_STATUSES = [
  'DRAFT',
  'SENT',
  'FAILED',
] as const;
export type MarketingCampaignStatus =
  (typeof MARKETING_CAMPAIGN_STATUSES)[number];
export const marketingCampaignStatusSchema = z.enum(
  MARKETING_CAMPAIGN_STATUSES,
);

export const BLOG_POST_STATUSES = ['DRAFT', 'PUBLISHED'] as const;
export type BlogPostStatus = (typeof BLOG_POST_STATUSES)[number];
export const blogPostStatusSchema = z.enum(BLOG_POST_STATUSES);

export const MARKETING_TAG_SLUG_MAX = 80;
export const MARKETING_TAG_NAME_MAX = 120;
export const MARKETING_EMAIL_MAX = 254;
export const MARKETING_FIRST_NAME_MAX = 80;
export const MARKETING_SOURCE_MAX = 120;
export const MARKETING_TITLE_MAX = 200;
export const MARKETING_SUBJECT_MAX = 200;
export const MARKETING_BODY_MAX = 50_000;
export const BLOG_SLUG_MAX = 160;
export const BLOG_EXCERPT_MAX = 500;
export const BLOG_AUTHOR_NAME_MAX = 120;

export const BLOG_COVER_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;
export type BlogCoverMimeType =
  (typeof BLOG_COVER_ALLOWED_MIME_TYPES)[number];
export const blogCoverMimeTypeSchema = z.enum(BLOG_COVER_ALLOWED_MIME_TYPES);
export function isBlogCoverAllowedMimeType(
  value: string,
): value is BlogCoverMimeType {
  return (BLOG_COVER_ALLOWED_MIME_TYPES as readonly string[]).includes(value);
}
export const BLOG_COVER_MAX_BYTES = 5 * 1024 * 1024;

export const createBlogCoverUploadRequestSchema = z.object({
  mimeType: blogCoverMimeTypeSchema,
  sizeBytes: z.number().int().positive().max(BLOG_COVER_MAX_BYTES),
  originalFilename: z.string().trim().min(1).max(255),
});
export type CreateBlogCoverUploadRequest = z.infer<
  typeof createBlogCoverUploadRequestSchema
>;

export const blogCoverUploadResponseSchema = z.object({
  uploadUrl: z.string().url(),
  expiresInSeconds: z.number().int().positive(),
  coverStorageKey: z.string().min(1),
});
export type BlogCoverUploadResponse = z.infer<
  typeof blogCoverUploadResponseSchema
>;

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(MARKETING_TAG_SLUG_MAX)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Slug must be lowercase kebab-case (a-z, 0-9, hyphens).',
  );

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(MARKETING_EMAIL_MAX);

export const marketingTagSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1).max(MARKETING_TAG_SLUG_MAX),
  name: z.string().min(1).max(MARKETING_TAG_NAME_MAX),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type MarketingTag = z.infer<typeof marketingTagSchema>;

export const marketingTagListResponseSchema = z.object({
  tags: z.array(marketingTagSchema),
});
export type MarketingTagListResponse = z.infer<
  typeof marketingTagListResponseSchema
>;

export const createMarketingTagRequestSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1).max(MARKETING_TAG_NAME_MAX),
});
export type CreateMarketingTagRequest = z.infer<
  typeof createMarketingTagRequestSchema
>;

export const marketingContactSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email().max(MARKETING_EMAIL_MAX),
  firstName: z.string().max(MARKETING_FIRST_NAME_MAX).nullable(),
  status: marketingContactStatusSchema,
  consentAt: z.string().datetime(),
  source: z.string().min(1).max(MARKETING_SOURCE_MAX),
  tagIds: z.array(z.string().uuid()),
  tags: z.array(
    z.object({
      id: z.string().uuid(),
      slug: z.string(),
      name: z.string(),
    }),
  ),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type MarketingContact = z.infer<typeof marketingContactSchema>;

export const marketingContactListResponseSchema = z.object({
  contacts: z.array(marketingContactSchema),
});
export type MarketingContactListResponse = z.infer<
  typeof marketingContactListResponseSchema
>;

export const marketingContactResponseSchema = z.object({
  contact: marketingContactSchema,
});
export type MarketingContactResponse = z.infer<
  typeof marketingContactResponseSchema
>;

export const createMarketingContactRequestSchema = z.object({
  email: emailSchema,
  firstName: z
    .string()
    .trim()
    .max(MARKETING_FIRST_NAME_MAX)
    .optional()
    .nullable(),
  tagIds: z.array(z.string().uuid()).max(40).optional(),
  source: z
    .string()
    .trim()
    .min(1)
    .max(MARKETING_SOURCE_MAX)
    .optional()
    .default('admin'),
});
export type CreateMarketingContactRequest = z.infer<
  typeof createMarketingContactRequestSchema
>;

export const updateMarketingContactRequestSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .max(MARKETING_FIRST_NAME_MAX)
      .nullable()
      .optional(),
    status: marketingContactStatusSchema.optional(),
    tagIds: z.array(z.string().uuid()).max(40).optional(),
  })
  .refine(
    (value) =>
      value.firstName !== undefined ||
      value.status !== undefined ||
      value.tagIds !== undefined,
    { message: 'At least one field is required.' },
  );
export type UpdateMarketingContactRequest = z.infer<
  typeof updateMarketingContactRequestSchema
>;

/** Max rows per CSV/Excel import (SA/Director). */
export const MARKETING_CONTACT_IMPORT_MAX_ROWS = 2000;

export const importMarketingContactRowSchema = z.object({
  email: emailSchema,
  firstName: z
    .string()
    .trim()
    .max(MARKETING_FIRST_NAME_MAX)
    .optional()
    .nullable(),
  status: marketingContactStatusSchema.optional(),
  /** Tag slugs; unknown slugs are created on import. */
  tagSlugs: z.array(slugSchema).max(40).optional(),
});
export type ImportMarketingContactRow = z.infer<
  typeof importMarketingContactRowSchema
>;

export const importMarketingContactsRequestSchema = z.object({
  rows: z
    .array(importMarketingContactRowSchema)
    .min(1)
    .max(MARKETING_CONTACT_IMPORT_MAX_ROWS),
});
export type ImportMarketingContactsRequest = z.infer<
  typeof importMarketingContactsRequestSchema
>;

export const importMarketingContactsResponseSchema = z.object({
  created: z.number().int().nonnegative(),
  updated: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
  errors: z.array(
    z.object({
      row: z.number().int().positive(),
      email: z.string().optional(),
      message: z.string(),
    }),
  ),
});
export type ImportMarketingContactsResponse = z.infer<
  typeof importMarketingContactsResponseSchema
>;

export const publicMarketingSubscribeRequestSchema = z.object({
  email: emailSchema,
  firstName: z
    .string()
    .trim()
    .max(MARKETING_FIRST_NAME_MAX)
    .optional()
    .nullable(),
  tagSlug: slugSchema.optional(),
  /** Must be true — consent checkbox. */
  consent: z.literal(true),
  /**
   * Honeypot: bots fill this; humans leave it empty. Non-empty values are
   * accepted by the schema and silently ignored by the API (fake 200).
   */
  website: z.string().max(200).optional(),
});
export type PublicMarketingSubscribeRequest = z.infer<
  typeof publicMarketingSubscribeRequestSchema
>;

export const publicMarketingSubscribeResponseSchema = z.object({
  ok: z.literal(true),
});
export type PublicMarketingSubscribeResponse = z.infer<
  typeof publicMarketingSubscribeResponseSchema
>;

export const marketingCampaignSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(MARKETING_TITLE_MAX),
  subject: z.string().min(1).max(MARKETING_SUBJECT_MAX),
  bodyText: z.string().min(1).max(MARKETING_BODY_MAX),
  status: marketingCampaignStatusSchema,
  tagId: z.string().uuid().nullable(),
  tag: z
    .object({
      id: z.string().uuid(),
      slug: z.string(),
      name: z.string(),
    })
    .nullable(),
  sentAt: z.string().datetime().nullable(),
  sentCount: z.number().int().nonnegative(),
  failedCount: z.number().int().nonnegative(),
  lastError: z.string().max(500).nullable(),
  /** User ids are UUIDs in Postgres; tests may use opaque strings. */
  createdByUserId: z.string().min(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type MarketingCampaign = z.infer<typeof marketingCampaignSchema>;

export const marketingCampaignListResponseSchema = z.object({
  campaigns: z.array(marketingCampaignSchema),
});
export type MarketingCampaignListResponse = z.infer<
  typeof marketingCampaignListResponseSchema
>;

export const marketingCampaignResponseSchema = z.object({
  campaign: marketingCampaignSchema,
});
export type MarketingCampaignResponse = z.infer<
  typeof marketingCampaignResponseSchema
>;

export const createMarketingCampaignRequestSchema = z.object({
  title: z.string().trim().min(1).max(MARKETING_TITLE_MAX),
  subject: z.string().trim().min(1).max(MARKETING_SUBJECT_MAX),
  bodyText: z.string().trim().min(1).max(MARKETING_BODY_MAX),
  tagId: z.string().uuid().nullable().optional(),
});
export type CreateMarketingCampaignRequest = z.infer<
  typeof createMarketingCampaignRequestSchema
>;

export const updateMarketingCampaignRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(MARKETING_TITLE_MAX).optional(),
    subject: z.string().trim().min(1).max(MARKETING_SUBJECT_MAX).optional(),
    bodyText: z.string().trim().min(1).max(MARKETING_BODY_MAX).optional(),
    tagId: z.string().uuid().nullable().optional(),
  })
  .refine(
    (value) =>
      value.title !== undefined ||
      value.subject !== undefined ||
      value.bodyText !== undefined ||
      value.tagId !== undefined,
    { message: 'At least one field is required.' },
  );
export type UpdateMarketingCampaignRequest = z.infer<
  typeof updateMarketingCampaignRequestSchema
>;

export const sendMarketingCampaignResponseSchema = z.object({
  campaign: marketingCampaignSchema,
});
export type SendMarketingCampaignResponse = z.infer<
  typeof sendMarketingCampaignResponseSchema
>;

export const blogPostSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1).max(BLOG_SLUG_MAX),
  title: z.string().min(1).max(MARKETING_TITLE_MAX),
  excerpt: z.string().min(1).max(BLOG_EXCERPT_MAX),
  bodyMarkdown: z.string().min(1).max(MARKETING_BODY_MAX),
  status: blogPostStatusSchema,
  publishedAt: z.string().datetime().nullable(),
  coverUrl: z.string().url().nullable(),
  authorName: z.string().max(BLOG_AUTHOR_NAME_MAX).nullable(),
  tagIds: z.array(z.string().uuid()),
  tags: z.array(
    z.object({
      id: z.string().uuid(),
      slug: z.string(),
      name: z.string(),
    }),
  ),
  updatedByUserId: z.string().min(1).nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type BlogPost = z.infer<typeof blogPostSchema>;

export const blogPostListResponseSchema = z.object({
  posts: z.array(blogPostSchema),
});
export type BlogPostListResponse = z.infer<typeof blogPostListResponseSchema>;

export const blogPostResponseSchema = z.object({
  post: blogPostSchema,
});
export type BlogPostResponse = z.infer<typeof blogPostResponseSchema>;

export const createBlogPostRequestSchema = z.object({
  slug: slugSchema.max(BLOG_SLUG_MAX),
  title: z.string().trim().min(1).max(MARKETING_TITLE_MAX),
  excerpt: z.string().trim().min(1).max(BLOG_EXCERPT_MAX),
  bodyMarkdown: z.string().trim().min(1).max(MARKETING_BODY_MAX),
  status: blogPostStatusSchema.optional().default('DRAFT'),
  authorName: z
    .string()
    .trim()
    .max(BLOG_AUTHOR_NAME_MAX)
    .optional()
    .nullable(),
  tagIds: z.array(z.string().uuid()).max(40).optional(),
});
export type CreateBlogPostRequest = z.infer<typeof createBlogPostRequestSchema>;

export const updateBlogPostRequestSchema = z
  .object({
    slug: slugSchema.max(BLOG_SLUG_MAX).optional(),
    title: z.string().trim().min(1).max(MARKETING_TITLE_MAX).optional(),
    excerpt: z.string().trim().min(1).max(BLOG_EXCERPT_MAX).optional(),
    bodyMarkdown: z.string().trim().min(1).max(MARKETING_BODY_MAX).optional(),
    status: blogPostStatusSchema.optional(),
    authorName: z
      .string()
      .trim()
      .max(BLOG_AUTHOR_NAME_MAX)
      .nullable()
      .optional(),
    tagIds: z.array(z.string().uuid()).max(40).optional(),
  })
  .refine(
    (value) =>
      value.slug !== undefined ||
      value.title !== undefined ||
      value.excerpt !== undefined ||
      value.bodyMarkdown !== undefined ||
      value.status !== undefined ||
      value.authorName !== undefined ||
      value.tagIds !== undefined,
    { message: 'At least one field is required.' },
  );
export type UpdateBlogPostRequest = z.infer<typeof updateBlogPostRequestSchema>;

const publicBlogTagSchema = z.object({
  slug: z.string(),
  name: z.string(),
});

/** List/tag cards — no body Markdown (lighter payload). */
export const publicBlogPostSummarySchema = z.object({
  slug: z.string(),
  title: z.string(),
  excerpt: z.string(),
  publishedAt: z.string().datetime(),
  coverUrl: z.string().url().nullable(),
  authorName: z.string().nullable(),
  tags: z.array(publicBlogTagSchema),
});
export type PublicBlogPostSummary = z.infer<typeof publicBlogPostSummarySchema>;

/** Detail page — summary fields + body. */
export const publicBlogPostSchema = publicBlogPostSummarySchema.extend({
  bodyMarkdown: z.string(),
});
export type PublicBlogPost = z.infer<typeof publicBlogPostSchema>;

export const publicBlogPostListResponseSchema = z.object({
  posts: z.array(publicBlogPostSummarySchema),
});
export type PublicBlogPostListResponse = z.infer<
  typeof publicBlogPostListResponseSchema
>;

export const publicBlogPostResponseSchema = z.object({
  post: publicBlogPostSchema,
});
export type PublicBlogPostResponse = z.infer<
  typeof publicBlogPostResponseSchema
>;

export const publicBlogSlugsResponseSchema = z.object({
  slugs: z.array(z.string()),
});
export type PublicBlogSlugsResponse = z.infer<
  typeof publicBlogSlugsResponseSchema
>;

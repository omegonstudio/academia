import type {
  BlogPost,
  MarketingCampaign,
  MarketingContact,
  MarketingTag,
  PublicBlogPost,
  PublicBlogPostSummary,
} from '@academia/shared';
import type {
  BlogPostRecord,
  MarketingCampaignRecord,
  MarketingContactRecord,
  MarketingTagRecord,
} from './marketing-types.js';

export function toMarketingTagDto(row: MarketingTagRecord): MarketingTag {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toMarketingContactDto(
  row: MarketingContactRecord,
): MarketingContact {
  return {
    id: row.id,
    email: row.email,
    firstName: row.firstName,
    status: row.status,
    consentAt: row.consentAt.toISOString(),
    source: row.source,
    tagIds: row.tags.map((t) => t.id),
    tags: row.tags,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toMarketingCampaignDto(
  row: MarketingCampaignRecord,
): MarketingCampaign {
  return {
    id: row.id,
    title: row.title,
    subject: row.subject,
    bodyText: row.bodyText,
    status: row.status,
    tagId: row.tagId,
    tag: row.tag,
    sentAt: row.sentAt ? row.sentAt.toISOString() : null,
    sentCount: row.sentCount,
    failedCount: row.failedCount,
    lastError: row.lastError,
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toBlogPostDto(
  row: BlogPostRecord,
  coverUrl: string | null = null,
): BlogPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    bodyMarkdown: row.bodyMarkdown,
    status: row.status,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    coverUrl,
    authorName: row.authorName,
    tagIds: row.tags.map((t) => t.id),
    tags: row.tags,
    updatedByUserId: row.updatedByUserId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toPublicBlogPostSummaryDto(
  row: BlogPostRecord,
  coverUrl: string | null = null,
): PublicBlogPostSummary {
  if (row.status !== 'PUBLISHED' || !row.publishedAt) {
    throw new Error('Expected published blog post');
  }
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    publishedAt: row.publishedAt.toISOString(),
    coverUrl,
    authorName: row.authorName,
    tags: row.tags.map((t) => ({ slug: t.slug, name: t.name })),
  };
}

export function toPublicBlogPostDto(
  row: BlogPostRecord,
  coverUrl: string | null = null,
): PublicBlogPost {
  return {
    ...toPublicBlogPostSummaryDto(row, coverUrl),
    bodyMarkdown: row.bodyMarkdown,
  };
}

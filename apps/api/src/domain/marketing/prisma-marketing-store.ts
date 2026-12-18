import { randomUUID } from 'node:crypto';
import type { Database } from '../../lib/prisma.js';
import type { MarketingStore } from './marketing-store.js';
import type {
  BlogPostRecord,
  MarketingCampaignRecord,
  MarketingContactRecord,
  MarketingTagRecord,
  MarketingTagRef,
} from './marketing-types.js';

type TagRow = {
  id: string;
  slug: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

function toTag(row: TagRow): MarketingTagRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toTagRef(row: { id: string; slug: string; name: string }): MarketingTagRef {
  return { id: row.id, slug: row.slug, name: row.name };
}

function mapContact(row: {
  id: string;
  email: string;
  firstName: string | null;
  status: MarketingContactRecord['status'];
  consentAt: Date;
  source: string;
  createdAt: Date;
  updatedAt: Date;
  tags: Array<{ tag: { id: string; slug: string; name: string } }>;
}): MarketingContactRecord {
  return {
    id: row.id,
    email: row.email,
    firstName: row.firstName,
    status: row.status,
    consentAt: row.consentAt,
    source: row.source,
    tags: row.tags.map((t) => toTagRef(t.tag)),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapCampaign(row: {
  id: string;
  title: string;
  subject: string;
  bodyText: string;
  status: MarketingCampaignRecord['status'];
  tagId: string | null;
  sentAt: Date | null;
  sentCount: number;
  failedCount: number;
  lastError: string | null;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
  tag: { id: string; slug: string; name: string } | null;
}): MarketingCampaignRecord {
  return {
    id: row.id,
    title: row.title,
    subject: row.subject,
    bodyText: row.bodyText,
    status: row.status,
    tagId: row.tagId,
    tag: row.tag ? toTagRef(row.tag) : null,
    sentAt: row.sentAt,
    sentCount: row.sentCount,
    failedCount: row.failedCount,
    lastError: row.lastError,
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapPost(row: {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  bodyMarkdown: string;
  status: BlogPostRecord['status'];
  publishedAt: Date | null;
  coverStorageKey: string | null;
  authorName: string | null;
  updatedByUserId: string | null;
  createdAt: Date;
  updatedAt: Date;
  tags: Array<{ tag: { id: string; slug: string; name: string } }>;
}): BlogPostRecord {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    bodyMarkdown: row.bodyMarkdown,
    status: row.status,
    publishedAt: row.publishedAt,
    coverStorageKey: row.coverStorageKey,
    authorName: row.authorName,
    tags: row.tags.map((t) => toTagRef(t.tag)),
    updatedByUserId: row.updatedByUserId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const contactInclude = {
  tags: { include: { tag: true } },
} as const;

const campaignInclude = { tag: true } as const;

const postInclude = {
  tags: { include: { tag: true } },
} as const;

export function createPrismaMarketingStore(db: Database): MarketingStore {
  return {
    async ensureDefaultTags(defaults) {
      for (const item of defaults) {
        const existing = await db.marketingTag.findUnique({
          where: { slug: item.slug },
        });
        if (!existing) {
          await db.marketingTag.create({
            data: {
              id: randomUUID(),
              slug: item.slug,
              name: item.name,
            },
          });
        }
      }
      return this.listTags();
    },

    async listTags() {
      const rows = await db.marketingTag.findMany({
        orderBy: { slug: 'asc' },
      });
      return rows.map(toTag);
    },

    async createTag(input) {
      const row = await db.marketingTag.create({
        data: {
          id: randomUUID(),
          slug: input.slug,
          name: input.name,
        },
      });
      return toTag(row);
    },

    async findTagBySlug(slug) {
      const row = await db.marketingTag.findUnique({ where: { slug } });
      return row ? toTag(row) : null;
    },

    async findTagById(id) {
      const row = await db.marketingTag.findUnique({ where: { id } });
      return row ? toTag(row) : null;
    },

    async listContacts() {
      const rows = await db.marketingContact.findMany({
        include: contactInclude,
        orderBy: { createdAt: 'desc' },
      });
      return rows.map(mapContact);
    },

    async getContact(id) {
      const row = await db.marketingContact.findUnique({
        where: { id },
        include: contactInclude,
      });
      return row ? mapContact(row) : null;
    },

    async findContactByEmail(email) {
      const row = await db.marketingContact.findUnique({
        where: { email },
        include: contactInclude,
      });
      return row ? mapContact(row) : null;
    },

    async createContact(input) {
      const row = await db.marketingContact.create({
        data: {
          id: randomUUID(),
          email: input.email,
          firstName: input.firstName,
          status: input.status,
          consentAt: input.consentAt,
          source: input.source,
          tags: {
            create: input.tagIds.map((tagId) => ({ tagId })),
          },
        },
        include: contactInclude,
      });
      return mapContact(row);
    },

    async updateContact(id, patch) {
      const existing = await db.marketingContact.findUnique({ where: { id } });
      if (!existing) return null;

      await db.$transaction(async (tx) => {
        await tx.marketingContact.update({
          where: { id },
          data: {
            ...(patch.firstName !== undefined
              ? { firstName: patch.firstName }
              : {}),
            ...(patch.status !== undefined ? { status: patch.status } : {}),
            ...(patch.consentAt !== undefined
              ? { consentAt: patch.consentAt }
              : {}),
            ...(patch.source !== undefined ? { source: patch.source } : {}),
          },
        });
        if (patch.tagIds !== undefined) {
          await tx.marketingContactTag.deleteMany({ where: { contactId: id } });
          if (patch.tagIds.length > 0) {
            await tx.marketingContactTag.createMany({
              data: patch.tagIds.map((tagId) => ({ contactId: id, tagId })),
            });
          }
        }
      });

      return this.getContact(id);
    },

    async listSubscribedRecipients(tagId) {
      const rows = await db.marketingContact.findMany({
        where: {
          status: 'SUBSCRIBED',
          ...(tagId
            ? { tags: { some: { tagId } } }
            : {}),
        },
        select: { id: true, email: true, firstName: true },
        orderBy: { email: 'asc' },
      });
      return rows;
    },

    async listCampaigns() {
      const rows = await db.marketingCampaign.findMany({
        include: campaignInclude,
        orderBy: { createdAt: 'desc' },
      });
      return rows.map(mapCampaign);
    },

    async getCampaign(id) {
      const row = await db.marketingCampaign.findUnique({
        where: { id },
        include: campaignInclude,
      });
      return row ? mapCampaign(row) : null;
    },

    async createCampaign(input) {
      const row = await db.marketingCampaign.create({
        data: {
          id: randomUUID(),
          title: input.title,
          subject: input.subject,
          bodyText: input.bodyText,
          tagId: input.tagId,
          createdByUserId: input.createdByUserId,
        },
        include: campaignInclude,
      });
      return mapCampaign(row);
    },

    async updateCampaign(id, patch) {
      const existing = await db.marketingCampaign.findUnique({ where: { id } });
      if (!existing) return null;
      const row = await db.marketingCampaign.update({
        where: { id },
        data: {
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.subject !== undefined ? { subject: patch.subject } : {}),
          ...(patch.bodyText !== undefined ? { bodyText: patch.bodyText } : {}),
          ...(patch.tagId !== undefined ? { tagId: patch.tagId } : {}),
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.sentAt !== undefined ? { sentAt: patch.sentAt } : {}),
          ...(patch.sentCount !== undefined
            ? { sentCount: patch.sentCount }
            : {}),
          ...(patch.failedCount !== undefined
            ? { failedCount: patch.failedCount }
            : {}),
          ...(patch.lastError !== undefined
            ? { lastError: patch.lastError }
            : {}),
        },
        include: campaignInclude,
      });
      return mapCampaign(row);
    },

    async listBlogPosts(options) {
      const rows = await db.blogPost.findMany({
        where: options?.status ? { status: options.status } : undefined,
        include: postInclude,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      });
      return rows.map(mapPost);
    },

    async getBlogPost(id) {
      const row = await db.blogPost.findUnique({
        where: { id },
        include: postInclude,
      });
      return row ? mapPost(row) : null;
    },

    async findBlogPostBySlug(slug) {
      const row = await db.blogPost.findUnique({
        where: { slug },
        include: postInclude,
      });
      return row ? mapPost(row) : null;
    },

    async createBlogPost(input) {
      const row = await db.blogPost.create({
        data: {
          id: randomUUID(),
          slug: input.slug,
          title: input.title,
          excerpt: input.excerpt,
          bodyMarkdown: input.bodyMarkdown,
          status: input.status,
          publishedAt: input.publishedAt,
          authorName: input.authorName,
          updatedByUserId: input.updatedByUserId,
          tags: {
            create: input.tagIds.map((tagId) => ({ tagId })),
          },
        },
        include: postInclude,
      });
      return mapPost(row);
    },

    async updateBlogPost(id, patch) {
      const existing = await db.blogPost.findUnique({ where: { id } });
      if (!existing) return null;

      await db.$transaction(async (tx) => {
        await tx.blogPost.update({
          where: { id },
          data: {
            ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.excerpt !== undefined ? { excerpt: patch.excerpt } : {}),
            ...(patch.bodyMarkdown !== undefined
              ? { bodyMarkdown: patch.bodyMarkdown }
              : {}),
            ...(patch.status !== undefined ? { status: patch.status } : {}),
            ...(patch.publishedAt !== undefined
              ? { publishedAt: patch.publishedAt }
              : {}),
            ...(patch.authorName !== undefined
              ? { authorName: patch.authorName }
              : {}),
            ...(patch.coverStorageKey !== undefined
              ? { coverStorageKey: patch.coverStorageKey }
              : {}),
            ...(patch.updatedByUserId !== undefined
              ? { updatedByUserId: patch.updatedByUserId }
              : {}),
          },
        });
        if (patch.tagIds !== undefined) {
          await tx.blogPostTag.deleteMany({ where: { postId: id } });
          if (patch.tagIds.length > 0) {
            await tx.blogPostTag.createMany({
              data: patch.tagIds.map((tagId) => ({ postId: id, tagId })),
            });
          }
        }
      });

      return this.getBlogPost(id);
    },

    async listPublishedBlogSlugs() {
      const rows = await db.blogPost.findMany({
        where: { status: 'PUBLISHED' },
        select: { slug: true },
        orderBy: { publishedAt: 'desc' },
      });
      return rows.map((r) => r.slug);
    },
  };
}

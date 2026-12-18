import { randomUUID } from 'node:crypto';
import type { MarketingStore } from './marketing-store.js';
import type {
  BlogPostRecord,
  MarketingCampaignRecord,
  MarketingContactRecord,
  MarketingTagRecord,
  MarketingTagRef,
} from './marketing-types.js';

function cloneTag(t: MarketingTagRecord): MarketingTagRecord {
  return { ...t };
}

function cloneContact(c: MarketingContactRecord): MarketingContactRecord {
  return { ...c, tags: c.tags.map((t) => ({ ...t })) };
}

function cloneCampaign(c: MarketingCampaignRecord): MarketingCampaignRecord {
  return { ...c, tag: c.tag ? { ...c.tag } : null };
}

function clonePost(p: BlogPostRecord): BlogPostRecord {
  return { ...p, tags: p.tags.map((t) => ({ ...t })) };
}

export function createInMemoryMarketingStore(): MarketingStore & {
  clear(): void;
} {
  const tags = new Map<string, MarketingTagRecord>();
  const contacts = new Map<string, MarketingContactRecord>();
  const campaigns = new Map<string, MarketingCampaignRecord>();
  const posts = new Map<string, BlogPostRecord>();

  function resolveTags(tagIds: string[]): MarketingTagRef[] {
    const out: MarketingTagRef[] = [];
    for (const id of tagIds) {
      const tag = tags.get(id);
      if (tag) out.push({ id: tag.id, slug: tag.slug, name: tag.name });
    }
    return out;
  }

  return {
    clear() {
      tags.clear();
      contacts.clear();
      campaigns.clear();
      posts.clear();
    },

    async ensureDefaultTags(defaults) {
      for (const item of defaults) {
        const found = [...tags.values()].find((t) => t.slug === item.slug);
        if (!found) {
          const now = new Date();
          const row: MarketingTagRecord = {
            id: randomUUID(),
            slug: item.slug,
            name: item.name,
            createdAt: now,
            updatedAt: now,
          };
          tags.set(row.id, row);
        }
      }
      return this.listTags();
    },

    async listTags() {
      return [...tags.values()]
        .sort((a, b) => a.slug.localeCompare(b.slug))
        .map(cloneTag);
    },

    async createTag(input) {
      const now = new Date();
      const row: MarketingTagRecord = {
        id: randomUUID(),
        slug: input.slug,
        name: input.name,
        createdAt: now,
        updatedAt: now,
      };
      tags.set(row.id, row);
      return cloneTag(row);
    },

    async findTagBySlug(slug) {
      const row = [...tags.values()].find((t) => t.slug === slug);
      return row ? cloneTag(row) : null;
    },

    async findTagById(id) {
      const row = tags.get(id);
      return row ? cloneTag(row) : null;
    },

    async listContacts() {
      return [...contacts.values()]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .map(cloneContact);
    },

    async getContact(id) {
      const row = contacts.get(id);
      return row ? cloneContact(row) : null;
    },

    async findContactByEmail(email) {
      const row = [...contacts.values()].find((c) => c.email === email);
      return row ? cloneContact(row) : null;
    },

    async createContact(input) {
      const now = new Date();
      const row: MarketingContactRecord = {
        id: randomUUID(),
        email: input.email,
        firstName: input.firstName,
        status: input.status,
        consentAt: input.consentAt,
        source: input.source,
        tags: resolveTags(input.tagIds),
        createdAt: now,
        updatedAt: now,
      };
      contacts.set(row.id, row);
      return cloneContact(row);
    },

    async updateContact(id, patch) {
      const existing = contacts.get(id);
      if (!existing) return null;
      const next: MarketingContactRecord = {
        ...existing,
        ...(patch.firstName !== undefined ? { firstName: patch.firstName } : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.consentAt !== undefined ? { consentAt: patch.consentAt } : {}),
        ...(patch.source !== undefined ? { source: patch.source } : {}),
        ...(patch.tagIds !== undefined
          ? { tags: resolveTags(patch.tagIds) }
          : {}),
        updatedAt: new Date(),
      };
      contacts.set(id, next);
      return cloneContact(next);
    },

    async listSubscribedRecipients(tagId) {
      return [...contacts.values()]
        .filter((c) => c.status === 'SUBSCRIBED')
        .filter((c) => (tagId ? c.tags.some((t) => t.id === tagId) : true))
        .sort((a, b) => a.email.localeCompare(b.email))
        .map((c) => ({
          id: c.id,
          email: c.email,
          firstName: c.firstName,
        }));
    },

    async listCampaigns() {
      return [...campaigns.values()]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .map(cloneCampaign);
    },

    async getCampaign(id) {
      const row = campaigns.get(id);
      return row ? cloneCampaign(row) : null;
    },

    async createCampaign(input) {
      const now = new Date();
      const tag = input.tagId ? tags.get(input.tagId) : null;
      const row: MarketingCampaignRecord = {
        id: randomUUID(),
        title: input.title,
        subject: input.subject,
        bodyText: input.bodyText,
        status: 'DRAFT',
        tagId: input.tagId,
        tag: tag
          ? { id: tag.id, slug: tag.slug, name: tag.name }
          : null,
        sentAt: null,
        sentCount: 0,
        failedCount: 0,
        lastError: null,
        createdByUserId: input.createdByUserId,
        createdAt: now,
        updatedAt: now,
      };
      campaigns.set(row.id, row);
      return cloneCampaign(row);
    },

    async updateCampaign(id, patch) {
      const existing = campaigns.get(id);
      if (!existing) return null;
      let tag = existing.tag;
      let tagId = existing.tagId;
      if (patch.tagId !== undefined) {
        tagId = patch.tagId;
        const found = patch.tagId ? tags.get(patch.tagId) : null;
        tag = found
          ? { id: found.id, slug: found.slug, name: found.name }
          : null;
      }
      const next: MarketingCampaignRecord = {
        ...existing,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.subject !== undefined ? { subject: patch.subject } : {}),
        ...(patch.bodyText !== undefined ? { bodyText: patch.bodyText } : {}),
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
        tagId,
        tag,
        updatedAt: new Date(),
      };
      campaigns.set(id, next);
      return cloneCampaign(next);
    },

    async listBlogPosts(options) {
      return [...posts.values()]
        .filter((p) =>
          options?.status ? p.status === options.status : true,
        )
        .sort((a, b) => {
          const ap = a.publishedAt?.getTime() ?? 0;
          const bp = b.publishedAt?.getTime() ?? 0;
          return bp - ap || b.createdAt.getTime() - a.createdAt.getTime();
        })
        .map(clonePost);
    },

    async getBlogPost(id) {
      const row = posts.get(id);
      return row ? clonePost(row) : null;
    },

    async findBlogPostBySlug(slug) {
      const row = [...posts.values()].find((p) => p.slug === slug);
      return row ? clonePost(row) : null;
    },

    async createBlogPost(input) {
      const now = new Date();
      const row: BlogPostRecord = {
        id: randomUUID(),
        slug: input.slug,
        title: input.title,
        excerpt: input.excerpt,
        bodyMarkdown: input.bodyMarkdown,
        status: input.status,
        publishedAt: input.publishedAt,
        coverStorageKey: null,
        authorName: input.authorName,
        tags: resolveTags(input.tagIds),
        updatedByUserId: input.updatedByUserId,
        createdAt: now,
        updatedAt: now,
      };
      posts.set(row.id, row);
      return clonePost(row);
    },

    async updateBlogPost(id, patch) {
      const existing = posts.get(id);
      if (!existing) return null;
      const next: BlogPostRecord = {
        ...existing,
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
        ...(patch.tagIds !== undefined
          ? { tags: resolveTags(patch.tagIds) }
          : {}),
        ...(patch.updatedByUserId !== undefined
          ? { updatedByUserId: patch.updatedByUserId }
          : {}),
        updatedAt: new Date(),
      };
      posts.set(id, next);
      return clonePost(next);
    },

    async listPublishedBlogSlugs() {
      return [...posts.values()]
        .filter((p) => p.status === 'PUBLISHED')
        .sort(
          (a, b) =>
            (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0),
        )
        .map((p) => p.slug);
    },
  };
}

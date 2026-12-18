import type { EmailSender } from '../notifications/notification-types.js';
import type { MarketingStore } from './marketing-store.js';
import {
  DEFAULT_MARKETING_TAGS,
  type BlogPostRecord,
  type MarketingCampaignRecord,
  type MarketingContactRecord,
  type MarketingTagRecord,
} from './marketing-types.js';

function slugifyTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160) || 'post';
}

export class MarketingConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MarketingConflictError';
  }
}

export class MarketingNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MarketingNotFoundError';
  }
}

export class MarketingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MarketingValidationError';
  }
}

export function createMarketingService(options: {
  store: MarketingStore;
  emailSender: EmailSender;
}) {
  const { store, emailSender } = options;

  async function ensureTags(): Promise<MarketingTagRecord[]> {
    return store.ensureDefaultTags(DEFAULT_MARKETING_TAGS);
  }

  async function assertTagIds(tagIds: string[]): Promise<void> {
    for (const id of tagIds) {
      const tag = await store.findTagById(id);
      if (!tag) {
        throw new MarketingValidationError(`Unknown tag id: ${id}`);
      }
    }
  }

  return {
    ensureTags,

    async listTags() {
      await ensureTags();
      return store.listTags();
    },

    async createTag(input: { slug: string; name: string }) {
      await ensureTags();
      const existing = await store.findTagBySlug(input.slug);
      if (existing) {
        throw new MarketingConflictError('Tag slug already exists.');
      }
      return store.createTag(input);
    },

    async listContacts() {
      await ensureTags();
      return store.listContacts();
    },

    async getContact(id: string) {
      const contact = await store.getContact(id);
      if (!contact) throw new MarketingNotFoundError('Contact not found.');
      return contact;
    },

    async createContact(input: {
      email: string;
      firstName: string | null;
      tagIds: string[];
      source: string;
    }): Promise<MarketingContactRecord> {
      await ensureTags();
      await assertTagIds(input.tagIds);
      const existing = await store.findContactByEmail(input.email);
      if (existing) {
        throw new MarketingConflictError('Contact email already exists.');
      }
      return store.createContact({
        email: input.email,
        firstName: input.firstName,
        status: 'SUBSCRIBED',
        consentAt: new Date(),
        source: input.source,
        tagIds: input.tagIds,
      });
    },

    async updateContact(
      id: string,
      patch: {
        firstName?: string | null;
        status?: MarketingContactRecord['status'];
        tagIds?: string[];
      },
    ) {
      if (patch.tagIds) await assertTagIds(patch.tagIds);
      const updated = await store.updateContact(id, patch);
      if (!updated) throw new MarketingNotFoundError('Contact not found.');
      return updated;
    },

    /**
     * Bulk upsert from CSV/Excel rows. Unknown tag slugs are created.
     * Existing emails merge tags and optionally refresh name/status.
     */
    async importContacts(
      rows: ReadonlyArray<{
        email: string;
        firstName?: string | null;
        status?: MarketingContactRecord['status'];
        tagSlugs?: string[];
      }>,
    ): Promise<{
      created: number;
      updated: number;
      skipped: number;
      errors: Array<{ row: number; email?: string; message: string }>;
    }> {
      await ensureTags();
      let created = 0;
      let updated = 0;
      let skipped = 0;
      const errors: Array<{ row: number; email?: string; message: string }> =
        [];

      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i]!;
        const rowNumber = i + 1;
        try {
          const tagIds: string[] = [];
          for (const slug of row.tagSlugs ?? []) {
            let tag = await store.findTagBySlug(slug);
            if (!tag) {
              const name = slug
                .split('-')
                .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
                .join(' ');
              tag = await store.createTag({ slug, name });
            }
            tagIds.push(tag.id);
          }

          const existing = await store.findContactByEmail(row.email);
          if (!existing) {
            await store.createContact({
              email: row.email,
              firstName: row.firstName ?? null,
              status: row.status ?? 'SUBSCRIBED',
              consentAt: new Date(),
              source: 'csv_import',
              tagIds,
            });
            created += 1;
            continue;
          }

          const mergedTags = new Set(existing.tags.map((t) => t.id));
          for (const id of tagIds) mergedTags.add(id);

          await store.updateContact(existing.id, {
            firstName:
              row.firstName !== undefined &&
              row.firstName !== null &&
              row.firstName.length > 0
                ? row.firstName
                : existing.firstName,
            status: row.status ?? existing.status,
            tagIds: [...mergedTags],
          });
          updated += 1;
        } catch (error) {
          skipped += 1;
          errors.push({
            row: rowNumber,
            email: row.email,
            message:
              error instanceof Error ? error.message : 'Import row failed.',
          });
        }
      }

      return { created, updated, skipped, errors };
    },

    /**
     * Public subscribe: idempotent on email. Re-subscribes if unsubscribed,
     * merges tags, records consent.
     */
    async subscribePublic(input: {
      email: string;
      firstName: string | null;
      tagSlug: string | null;
      source: string;
    }): Promise<MarketingContactRecord> {
      await ensureTags();
      let tagId: string | null = null;
      if (input.tagSlug) {
        const tag = await store.findTagBySlug(input.tagSlug);
        if (!tag) {
          throw new MarketingValidationError('Unknown tag slug.');
        }
        tagId = tag.id;
      }

      const existing = await store.findContactByEmail(input.email);
      if (!existing) {
        return store.createContact({
          email: input.email,
          firstName: input.firstName,
          status: 'SUBSCRIBED',
          consentAt: new Date(),
          source: input.source,
          tagIds: tagId ? [tagId] : [],
        });
      }

      const nextTagIds = new Set(existing.tags.map((t) => t.id));
      if (tagId) nextTagIds.add(tagId);

      const updated = await store.updateContact(existing.id, {
        firstName:
          input.firstName !== null && input.firstName.length > 0
            ? input.firstName
            : existing.firstName,
        status: 'SUBSCRIBED',
        consentAt: new Date(),
        tagIds: [...nextTagIds],
        source: existing.source,
      });
      if (!updated) throw new MarketingNotFoundError('Contact not found.');
      return updated;
    },

    async listCampaigns() {
      await ensureTags();
      return store.listCampaigns();
    },

    async getCampaign(id: string) {
      const campaign = await store.getCampaign(id);
      if (!campaign) throw new MarketingNotFoundError('Campaign not found.');
      return campaign;
    },

    async createCampaign(input: {
      title: string;
      subject: string;
      bodyText: string;
      tagId: string | null;
      createdByUserId: string;
    }) {
      await ensureTags();
      if (input.tagId) {
        const tag = await store.findTagById(input.tagId);
        if (!tag) throw new MarketingValidationError('Unknown tag id.');
      }
      return store.createCampaign(input);
    },

    async updateCampaign(
      id: string,
      patch: {
        title?: string;
        subject?: string;
        bodyText?: string;
        tagId?: string | null;
      },
    ) {
      const existing = await store.getCampaign(id);
      if (!existing) throw new MarketingNotFoundError('Campaign not found.');
      if (existing.status !== 'DRAFT' && existing.status !== 'FAILED') {
        throw new MarketingValidationError(
          'Only DRAFT or FAILED campaigns can be edited.',
        );
      }
      if (patch.tagId) {
        const tag = await store.findTagById(patch.tagId);
        if (!tag) throw new MarketingValidationError('Unknown tag id.');
      }
      const updated = await store.updateCampaign(id, patch);
      if (!updated) throw new MarketingNotFoundError('Campaign not found.');
      return updated;
    },

    /**
     * Send to SUBSCRIBED contacts with the campaign tag (or all if no tag).
     * Per-recipient failures do not abort the batch.
     */
    async sendCampaign(id: string): Promise<MarketingCampaignRecord> {
      const campaign = await store.getCampaign(id);
      if (!campaign) throw new MarketingNotFoundError('Campaign not found.');
      if (campaign.status === 'SENT') {
        throw new MarketingValidationError('Campaign already sent.');
      }

      const recipients = await store.listSubscribedRecipients(campaign.tagId);
      let sentCount = 0;
      let failedCount = 0;
      let lastError: string | null = null;

      for (const recipient of recipients) {
        const result = await emailSender.send({
          to: recipient.email,
          subject: campaign.subject,
          text: campaign.bodyText,
        });
        if (result.sent) {
          sentCount += 1;
        } else {
          failedCount += 1;
          lastError = result.skipped ?? 'send_failed';
        }
      }

      // No recipients: still mark SENT with zeros (empty audience).
      const status =
        recipients.length > 0 && sentCount === 0 ? 'FAILED' : 'SENT';

      const updated = await store.updateCampaign(id, {
        status,
        sentAt: new Date(),
        sentCount,
        failedCount,
        lastError,
      });
      if (!updated) throw new MarketingNotFoundError('Campaign not found.');
      return updated;
    },

    async prepareBlogPostFromCampaign(
      campaignId: string,
      actorUserId: string,
    ): Promise<BlogPostRecord> {
      const campaign = await store.getCampaign(campaignId);
      if (!campaign) throw new MarketingNotFoundError('Campaign not found.');

      const baseSlug = slugifyTitle(campaign.title);
      let slug = baseSlug;
      let n = 2;
      while (await store.findBlogPostBySlug(slug)) {
        slug = `${baseSlug}-${n}`.slice(0, 160);
        n += 1;
      }

      const excerpt =
        campaign.bodyText.trim().slice(0, 500) || campaign.subject;

      return store.createBlogPost({
        slug,
        title: campaign.title,
        excerpt,
        bodyMarkdown: campaign.bodyText,
        status: 'DRAFT',
        publishedAt: null,
        authorName: null,
        tagIds: campaign.tagId ? [campaign.tagId] : [],
        updatedByUserId: actorUserId,
      });
    },

    async listBlogPosts(options?: { status?: BlogPostRecord['status'] }) {
      await ensureTags();
      return store.listBlogPosts(options);
    },

    async getBlogPost(id: string) {
      const post = await store.getBlogPost(id);
      if (!post) throw new MarketingNotFoundError('Blog post not found.');
      return post;
    },

    async createBlogPost(input: {
      slug: string;
      title: string;
      excerpt: string;
      bodyMarkdown: string;
      status: BlogPostRecord['status'];
      authorName?: string | null;
      tagIds: string[];
      updatedByUserId: string;
    }) {
      await ensureTags();
      await assertTagIds(input.tagIds);
      const existing = await store.findBlogPostBySlug(input.slug);
      if (existing) {
        throw new MarketingConflictError('Blog slug already exists.');
      }
      const publishedAt =
        input.status === 'PUBLISHED' ? new Date() : null;
      const authorName =
        input.authorName === undefined
          ? null
          : input.authorName === null || input.authorName.trim() === ''
            ? null
            : input.authorName.trim();
      return store.createBlogPost({
        slug: input.slug,
        title: input.title,
        excerpt: input.excerpt,
        bodyMarkdown: input.bodyMarkdown,
        status: input.status,
        publishedAt,
        authorName,
        tagIds: input.tagIds,
        updatedByUserId: input.updatedByUserId,
      });
    },

    async updateBlogPost(
      id: string,
      patch: {
        slug?: string;
        title?: string;
        excerpt?: string;
        bodyMarkdown?: string;
        status?: BlogPostRecord['status'];
        authorName?: string | null;
        tagIds?: string[];
        updatedByUserId: string;
      },
    ) {
      const existing = await store.getBlogPost(id);
      if (!existing) throw new MarketingNotFoundError('Blog post not found.');

      if (patch.tagIds) await assertTagIds(patch.tagIds);
      if (patch.slug && patch.slug !== existing.slug) {
        const clash = await store.findBlogPostBySlug(patch.slug);
        if (clash) {
          throw new MarketingConflictError('Blog slug already exists.');
        }
      }

      let publishedAt: Date | null | undefined;
      if (patch.status === 'PUBLISHED' && existing.status !== 'PUBLISHED') {
        publishedAt = new Date();
      } else if (patch.status === 'DRAFT') {
        publishedAt = null;
      }

      const authorName =
        patch.authorName === undefined
          ? undefined
          : patch.authorName === null || patch.authorName.trim() === ''
            ? null
            : patch.authorName.trim();

      const updated = await store.updateBlogPost(id, {
        slug: patch.slug,
        title: patch.title,
        excerpt: patch.excerpt,
        bodyMarkdown: patch.bodyMarkdown,
        status: patch.status,
        tagIds: patch.tagIds,
        updatedByUserId: patch.updatedByUserId,
        ...(publishedAt !== undefined ? { publishedAt } : {}),
        ...(authorName !== undefined ? { authorName } : {}),
      });
      if (!updated) throw new MarketingNotFoundError('Blog post not found.');
      return updated;
    },

    async listPublishedPosts() {
      return store.listBlogPosts({ status: 'PUBLISHED' });
    },

    async getPublishedPostBySlug(slug: string) {
      const post = await store.findBlogPostBySlug(slug);
      if (!post || post.status !== 'PUBLISHED') {
        throw new MarketingNotFoundError('Blog post not found.');
      }
      return post;
    },

    async listPublishedPostsByTagSlug(tagSlug: string) {
      const tag = await store.findTagBySlug(tagSlug);
      if (!tag) throw new MarketingNotFoundError('Tag not found.');
      const posts = await store.listBlogPosts({ status: 'PUBLISHED' });
      return posts.filter((p) => p.tags.some((t) => t.id === tag.id));
    },

    async listPublishedBlogSlugs() {
      return store.listPublishedBlogSlugs();
    },
  };
}

export type MarketingService = ReturnType<typeof createMarketingService>;

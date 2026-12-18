import type {
  BlogPostStatus,
  MarketingCampaignStatus,
  MarketingContactStatus,
} from '@academia/shared';
import type {
  BlogPostRecord,
  MarketingCampaignRecord,
  MarketingContactRecord,
  MarketingTagRecord,
} from './marketing-types.js';

export interface MarketingStore {
  ensureDefaultTags(
    defaults: ReadonlyArray<{ slug: string; name: string }>,
  ): Promise<MarketingTagRecord[]>;

  listTags(): Promise<MarketingTagRecord[]>;
  createTag(input: {
    slug: string;
    name: string;
  }): Promise<MarketingTagRecord>;
  findTagBySlug(slug: string): Promise<MarketingTagRecord | null>;
  findTagById(id: string): Promise<MarketingTagRecord | null>;

  listContacts(): Promise<MarketingContactRecord[]>;
  getContact(id: string): Promise<MarketingContactRecord | null>;
  findContactByEmail(email: string): Promise<MarketingContactRecord | null>;
  createContact(input: {
    email: string;
    firstName: string | null;
    status: MarketingContactStatus;
    consentAt: Date;
    source: string;
    tagIds: string[];
  }): Promise<MarketingContactRecord>;
  updateContact(
    id: string,
    patch: {
      firstName?: string | null;
      status?: MarketingContactStatus;
      tagIds?: string[];
      consentAt?: Date;
      source?: string;
    },
  ): Promise<MarketingContactRecord | null>;
  /** SUBSCRIBED contacts; optionally filtered by tag. */
  listSubscribedRecipients(tagId: string | null): Promise<
    Array<{ id: string; email: string; firstName: string | null }>
  >;

  listCampaigns(): Promise<MarketingCampaignRecord[]>;
  getCampaign(id: string): Promise<MarketingCampaignRecord | null>;
  createCampaign(input: {
    title: string;
    subject: string;
    bodyText: string;
    tagId: string | null;
    createdByUserId: string;
  }): Promise<MarketingCampaignRecord>;
  updateCampaign(
    id: string,
    patch: {
      title?: string;
      subject?: string;
      bodyText?: string;
      tagId?: string | null;
      status?: MarketingCampaignStatus;
      sentAt?: Date | null;
      sentCount?: number;
      failedCount?: number;
      lastError?: string | null;
    },
  ): Promise<MarketingCampaignRecord | null>;

  listBlogPosts(options?: {
    status?: BlogPostStatus;
  }): Promise<BlogPostRecord[]>;
  getBlogPost(id: string): Promise<BlogPostRecord | null>;
  findBlogPostBySlug(slug: string): Promise<BlogPostRecord | null>;
  createBlogPost(input: {
    slug: string;
    title: string;
    excerpt: string;
    bodyMarkdown: string;
    status: BlogPostStatus;
    publishedAt: Date | null;
    authorName: string | null;
    tagIds: string[];
    updatedByUserId: string | null;
  }): Promise<BlogPostRecord>;
  updateBlogPost(
    id: string,
    patch: {
      slug?: string;
      title?: string;
      excerpt?: string;
      bodyMarkdown?: string;
      status?: BlogPostStatus;
      publishedAt?: Date | null;
      authorName?: string | null;
      coverStorageKey?: string | null;
      tagIds?: string[];
      updatedByUserId?: string | null;
    },
  ): Promise<BlogPostRecord | null>;
  listPublishedBlogSlugs(): Promise<string[]>;
}

import type {
  BlogPostStatus,
  MarketingCampaignStatus,
  MarketingContactStatus,
} from '@academia/shared';

export interface MarketingTagRecord {
  id: string;
  slug: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MarketingTagRef {
  id: string;
  slug: string;
  name: string;
}

export interface MarketingContactRecord {
  id: string;
  email: string;
  firstName: string | null;
  status: MarketingContactStatus;
  consentAt: Date;
  source: string;
  tags: MarketingTagRef[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MarketingCampaignRecord {
  id: string;
  title: string;
  subject: string;
  bodyText: string;
  status: MarketingCampaignStatus;
  tagId: string | null;
  tag: MarketingTagRef | null;
  sentAt: Date | null;
  sentCount: number;
  failedCount: number;
  lastError: string | null;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BlogPostRecord {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  bodyMarkdown: string;
  status: BlogPostStatus;
  publishedAt: Date | null;
  coverStorageKey: string | null;
  authorName: string | null;
  tags: MarketingTagRef[];
  updatedByUserId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Default tags for pills + newsletter + CEFR bands (idempotent seed). */
export const DEFAULT_MARKETING_TAGS: ReadonlyArray<{
  slug: string;
  name: string;
}> = [
  { slug: 'sindrome-del-impostor', name: 'Síndrome del impostor' },
  { slug: 'ensena-a-debatir', name: 'Enseña a debatir' },
  { slug: 'hablar-por-los-codos', name: 'Hablar por los codos' },
  { slug: 'newsletter', name: 'Newsletter' },
  { slug: 'nivel-a', name: 'Nivel A' },
  { slug: 'nivel-b', name: 'Nivel B' },
  { slug: 'nivel-c', name: 'Nivel C' },
];

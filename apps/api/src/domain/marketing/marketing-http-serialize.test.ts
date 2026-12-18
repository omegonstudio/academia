import { describe, expect, it } from 'vitest';
import {
  toPublicBlogPostDto,
  toPublicBlogPostSummaryDto,
} from './marketing-http-serialize.js';
import type { BlogPostRecord } from './marketing-types.js';

function publishedPost(
  overrides: Partial<BlogPostRecord> = {},
): BlogPostRecord {
  const now = new Date('2026-12-18T12:00:00.000Z');
  return {
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'favicon',
    title: 'Qué es un Favicon',
    excerpt: 'Un extracto corto.',
    bodyMarkdown: 'Cuerpo completo del artículo.\n\nSegundo párrafo.',
    status: 'PUBLISHED',
    publishedAt: now,
    coverStorageKey: null,
    authorName: 'Sara',
    tags: [{ id: 't1', slug: 'marketing', name: 'Marketing' }],
    updatedByUserId: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('public blog serialize', () => {
  it('summary omits bodyMarkdown and includes cover/author', () => {
    const summary = toPublicBlogPostSummaryDto(
      publishedPost({ coverStorageKey: 'blog-covers/x' }),
      'https://cdn.example/cover.jpg',
    );
    expect(summary).toEqual({
      slug: 'favicon',
      title: 'Qué es un Favicon',
      excerpt: 'Un extracto corto.',
      publishedAt: '2026-12-18T12:00:00.000Z',
      coverUrl: 'https://cdn.example/cover.jpg',
      authorName: 'Sara',
      tags: [{ slug: 'marketing', name: 'Marketing' }],
    });
    expect(summary).not.toHaveProperty('bodyMarkdown');
  });

  it('detail includes bodyMarkdown', () => {
    const detail = toPublicBlogPostDto(publishedPost(), null);
    expect(detail.bodyMarkdown).toContain('Cuerpo completo');
    expect(detail.coverUrl).toBeNull();
  });
});

import { randomUUID } from 'node:crypto';
import {
  isBlogCoverAllowedMimeType,
  BLOG_COVER_MAX_BYTES,
  type CreateBlogCoverUploadRequest,
  type BlogCoverUploadResponse,
} from '@academia/shared';
import type { ObjectStoragePort } from '../../storage/object-storage.js';
import {
  MATERIAL_MAGIC_PREFIX_BYTES,
  matchesMimeMagicBytes,
} from '../../storage/mime-magic.js';
import type { MarketingStore } from './marketing-store.js';
import {
  MarketingNotFoundError,
  MarketingValidationError,
} from './marketing-service.js';

export const BLOG_COVER_UPLOAD_TTL_SECONDS = 15 * 60;
export const BLOG_COVER_READ_TTL_SECONDS = 60 * 60;

export function buildBlogCoverStorageKey(
  postId: string,
  now: Date = new Date(),
): string {
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `blog-covers/${yyyy}/${mm}/${postId}/${randomUUID()}`;
}

export async function resolveBlogCoverUrl(
  storage: ObjectStoragePort | null | undefined,
  key: string | null | undefined,
): Promise<string | null> {
  if (!storage || !key) return null;
  try {
    return await storage.getSignedGetUrl({
      key,
      expiresInSeconds: BLOG_COVER_READ_TTL_SECONDS,
    });
  } catch {
    return null;
  }
}

export async function startBlogCoverUpload(
  store: MarketingStore,
  storage: ObjectStoragePort,
  input: {
    postId: string;
    body: CreateBlogCoverUploadRequest;
  },
): Promise<BlogCoverUploadResponse> {
  const post = await store.getBlogPost(input.postId);
  if (!post) throw new MarketingNotFoundError('Blog post not found.');
  if (!isBlogCoverAllowedMimeType(input.body.mimeType)) {
    throw new MarketingValidationError('mimeType is not allowed for covers.');
  }
  if (input.body.sizeBytes > BLOG_COVER_MAX_BYTES) {
    throw new MarketingValidationError(
      `sizeBytes exceeds the cover limit of ${BLOG_COVER_MAX_BYTES} bytes.`,
    );
  }
  const filename = input.body.originalFilename.trim();
  if (!filename || filename.includes('/') || filename.includes('\\')) {
    throw new MarketingValidationError(
      'originalFilename must be a safe basename.',
    );
  }

  const previousKey = post.coverStorageKey;
  const storageKey = buildBlogCoverStorageKey(post.id);
  await store.updateBlogPost(post.id, { coverStorageKey: storageKey });

  if (previousKey && previousKey !== storageKey) {
    try {
      await storage.delete(previousKey);
    } catch {
      // Best-effort cleanup.
    }
  }

  const uploadUrl = await storage.createPresignedPutUrl({
    key: storageKey,
    contentType: input.body.mimeType,
    contentLength: input.body.sizeBytes,
    expiresInSeconds: BLOG_COVER_UPLOAD_TTL_SECONDS,
  });

  return {
    uploadUrl,
    expiresInSeconds: BLOG_COVER_UPLOAD_TTL_SECONDS,
    coverStorageKey: storageKey,
  };
}

export async function completeBlogCoverUpload(
  store: MarketingStore,
  storage: ObjectStoragePort,
  postId: string,
): Promise<{ coverStorageKey: string }> {
  const post = await store.getBlogPost(postId);
  if (!post) throw new MarketingNotFoundError('Blog post not found.');
  if (!post.coverStorageKey) {
    throw new MarketingValidationError('Blog post is missing cover metadata.');
  }

  const head = await storage.head(post.coverStorageKey);
  if (!head) {
    throw new MarketingValidationError(
      'Uploaded cover was not found in storage.',
    );
  }
  if (head.contentLength <= 0 || head.contentLength > BLOG_COVER_MAX_BYTES) {
    throw new MarketingValidationError(
      'Uploaded cover size exceeds the configured limit.',
    );
  }
  if (
    head.contentType &&
    !isBlogCoverAllowedMimeType(head.contentType.split(';')[0]!.trim())
  ) {
    throw new MarketingValidationError('Uploaded cover MIME type is not allowed.');
  }

  const prefix = await storage.getPrefix(
    post.coverStorageKey,
    MATERIAL_MAGIC_PREFIX_BYTES,
  );
  const mime = (head.contentType ?? 'image/jpeg').split(';')[0]!.trim();
  if (
    !prefix ||
    !isBlogCoverAllowedMimeType(mime) ||
    !matchesMimeMagicBytes(mime, prefix)
  ) {
    throw new MarketingValidationError(
      'Uploaded cover content does not match an allowed image type.',
    );
  }

  return { coverStorageKey: post.coverStorageKey };
}

export async function clearBlogCover(
  store: MarketingStore,
  storage: ObjectStoragePort | null | undefined,
  postId: string,
): Promise<void> {
  const post = await store.getBlogPost(postId);
  if (!post) throw new MarketingNotFoundError('Blog post not found.');
  const previous = post.coverStorageKey;
  await store.updateBlogPost(postId, { coverStorageKey: null });
  if (previous && storage) {
    try {
      await storage.delete(previous);
    } catch {
      // Best-effort.
    }
  }
}

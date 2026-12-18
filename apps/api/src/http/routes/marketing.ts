import {
  blogCoverUploadResponseSchema,
  blogPostListResponseSchema,
  blogPostResponseSchema,
  createBlogCoverUploadRequestSchema,
  createBlogPostRequestSchema,
  createMarketingCampaignRequestSchema,
  createMarketingContactRequestSchema,
  createMarketingTagRequestSchema,
  importMarketingContactsRequestSchema,
  importMarketingContactsResponseSchema,
  marketingCampaignListResponseSchema,
  marketingCampaignResponseSchema,
  marketingContactListResponseSchema,
  marketingContactResponseSchema,
  marketingTagListResponseSchema,
  publicBlogPostListResponseSchema,
  publicBlogPostResponseSchema,
  publicBlogSlugsResponseSchema,
  publicMarketingSubscribeRequestSchema,
  publicMarketingSubscribeResponseSchema,
  sendMarketingCampaignResponseSchema,
  updateBlogPostRequestSchema,
  updateMarketingCampaignRequestSchema,
  updateMarketingContactRequestSchema,
  type BlogCoverUploadResponse,
  type BlogPostListResponse,
  type BlogPostResponse,
  type ImportMarketingContactsResponse,
  type MarketingCampaignListResponse,
  type MarketingCampaignResponse,
  type MarketingContactListResponse,
  type MarketingContactResponse,
  type MarketingTagListResponse,
  type PublicBlogPostListResponse,
  type PublicBlogPostResponse,
  type PublicBlogSlugsResponse,
  type PublicMarketingSubscribeResponse,
  type SendMarketingCampaignResponse,
  type SessionUser,
} from '@academia/shared';
import { Router } from 'express';
import {
  clearBlogCover,
  completeBlogCoverUpload,
  resolveBlogCoverUrl,
  startBlogCoverUpload,
} from '../../domain/marketing/blog-cover-service.js';
import {
  contactsImportTemplateCsv,
  contactsToCsv,
} from '../../domain/marketing/marketing-csv.js';
import {
  toBlogPostDto,
  toMarketingCampaignDto,
  toMarketingContactDto,
  toMarketingTagDto,
  toPublicBlogPostDto,
  toPublicBlogPostSummaryDto,
} from '../../domain/marketing/marketing-http-serialize.js';
import {
  MarketingConflictError,
  MarketingNotFoundError,
  MarketingValidationError,
  type MarketingService,
} from '../../domain/marketing/marketing-service.js';
import type { MarketingStore } from '../../domain/marketing/marketing-store.js';
import type { ObjectStoragePort } from '../../storage/object-storage.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors.js';
import {
  authenticate,
  type AuthenticateOptions,
} from '../middleware/authenticate.js';
import { rateLimit } from '../middleware/rate-limit.js';

export interface MarketingDependencies {
  authenticate: AuthenticateOptions;
  marketing: MarketingService;
  marketingStore: MarketingStore;
  objectStorage: ObjectStoragePort | null;
}

function assertDirectorOrSuperAdmin(user: SessionUser): void {
  if (user.role !== 'SUPER_ADMIN' && user.role !== 'DIRECTOR') {
    throw new ForbiddenError();
  }
}

function pathId(raw: string | string[] | undefined): string {
  if (typeof raw === 'string' && raw.length > 0) return raw;
  if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0];
  throw new BadRequestError('Missing path id.');
}

function mapServiceError(error: unknown): never {
  if (error instanceof MarketingNotFoundError) {
    throw new NotFoundError(error.message);
  }
  if (error instanceof MarketingConflictError) {
    throw new ConflictError(error.message);
  }
  if (error instanceof MarketingValidationError) {
    throw new BadRequestError(error.message);
  }
  throw error;
}

export function createMarketingRouter({
  authenticate: authOptions,
  marketing,
  marketingStore,
  objectStorage,
}: MarketingDependencies): Router {
  const router = Router();

  // ── Public subscribe ──────────────────────────────────────────────
  router.post(
    '/public/marketing/subscribe',
    rateLimit({ windowMs: 60_000, maxAttempts: 20 }),
    (req, res, next) => {
      void (async () => {
        try {
          const parsed = publicMarketingSubscribeRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid email and consent are required.',
            );
          }
          // Honeypot: if website has any content, pretend success.
          if (parsed.data.website && parsed.data.website.length > 0) {
            const body: PublicMarketingSubscribeResponse = { ok: true };
            publicMarketingSubscribeResponseSchema.parse(body);
            res.status(200).json(body);
            return;
          }

          const source = parsed.data.tagSlug
            ? `pill:${parsed.data.tagSlug}`
            : 'public_subscribe';

          await marketing.subscribePublic({
            email: parsed.data.email,
            firstName: parsed.data.firstName ?? null,
            tagSlug: parsed.data.tagSlug ?? null,
            source,
          });

          const body: PublicMarketingSubscribeResponse = { ok: true };
          publicMarketingSubscribeResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  // ── Public blog ───────────────────────────────────────────────────
  router.get('/public/blog', (_req, res, next) => {
    void (async () => {
      try {
        const posts = await marketing.listPublishedPosts();
        const body: PublicBlogPostListResponse = {
          posts: await Promise.all(
            posts.map(async (post) =>
              toPublicBlogPostSummaryDto(
                post,
                await resolveBlogCoverUrl(objectStorage, post.coverStorageKey),
              ),
            ),
          ),
        };
        publicBlogPostListResponseSchema.parse(body);
        res.setHeader('Cache-Control', 'public, max-age=60');
        res.status(200).json(body);
      } catch (error) {
        next(error);
      }
    })();
  });

  router.get('/public/blog/slugs', (_req, res, next) => {
    void (async () => {
      try {
        const slugs = await marketing.listPublishedBlogSlugs();
        const body: PublicBlogSlugsResponse = { slugs };
        publicBlogSlugsResponseSchema.parse(body);
        res.setHeader('Cache-Control', 'public, max-age=300');
        res.status(200).json(body);
      } catch (error) {
        next(error);
      }
    })();
  });

  router.get('/public/blog/tag/:slug', (req, res, next) => {
    void (async () => {
      try {
        const posts = await marketing.listPublishedPostsByTagSlug(
          pathId(req.params['slug']),
        );
        const body: PublicBlogPostListResponse = {
          posts: await Promise.all(
            posts.map(async (post) =>
              toPublicBlogPostSummaryDto(
                post,
                await resolveBlogCoverUrl(objectStorage, post.coverStorageKey),
              ),
            ),
          ),
        };
        publicBlogPostListResponseSchema.parse(body);
        res.setHeader('Cache-Control', 'public, max-age=60');
        res.status(200).json(body);
      } catch (error) {
        try {
          mapServiceError(error);
        } catch (mapped) {
          next(mapped);
        }
      }
    })();
  });

  router.get('/public/blog/:slug', (req, res, next) => {
    void (async () => {
      try {
        const post = await marketing.getPublishedPostBySlug(
          pathId(req.params['slug']),
        );
        const body: PublicBlogPostResponse = {
          post: toPublicBlogPostDto(
            post,
            await resolveBlogCoverUrl(objectStorage, post.coverStorageKey),
          ),
        };
        publicBlogPostResponseSchema.parse(body);
        res.setHeader('Cache-Control', 'public, max-age=60');
        res.status(200).json(body);
      } catch (error) {
        try {
          mapServiceError(error);
        } catch (mapped) {
          next(mapped);
        }
      }
    })();
  });

  // ── Admin tags ────────────────────────────────────────────────────
  router.get(
    '/marketing/tags',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const tags = await marketing.listTags();
          const body: MarketingTagListResponse = {
            tags: tags.map(toMarketingTagDto),
          };
          marketingTagListResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/marketing/tags',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const parsed = createMarketingTagRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError('Valid slug and name are required.');
          }
          const tag = await marketing.createTag(parsed.data);
          const body = { tag: toMarketingTagDto(tag) };
          res.status(201).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  // ── Admin contacts ────────────────────────────────────────────────
  router.get(
    '/marketing/contacts',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const contacts = await marketing.listContacts();
          const body: MarketingContactListResponse = {
            contacts: contacts.map(toMarketingContactDto),
          };
          marketingContactListResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  // Static paths before `/marketing/contacts/:id`.
  router.get(
    '/marketing/contacts/export',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const contacts = await marketing.listContacts();
          const csv = contactsToCsv(contacts);
          res.setHeader('Content-Type', 'text/csv; charset=utf-8');
          res.setHeader(
            'Content-Disposition',
            'attachment; filename="marketing-contacts.csv"',
          );
          res.status(200).send(csv);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.get(
    '/marketing/contacts/import-template',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const csv = contactsImportTemplateCsv();
          res.setHeader('Content-Type', 'text/csv; charset=utf-8');
          res.setHeader(
            'Content-Disposition',
            'attachment; filename="marketing-contacts-template.csv"',
          );
          res.status(200).send(csv);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/marketing/contacts/import',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const parsed = importMarketingContactsRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid rows[] with email are required (max 2000).',
            );
          }
          const result = await marketing.importContacts(parsed.data.rows);
          const body: ImportMarketingContactsResponse = result;
          importMarketingContactsResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  router.post(
    '/marketing/contacts',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const parsed = createMarketingContactRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError('Valid email is required.');
          }
          const contact = await marketing.createContact({
            email: parsed.data.email,
            firstName: parsed.data.firstName ?? null,
            tagIds: parsed.data.tagIds ?? [],
            source: parsed.data.source ?? 'admin',
          });
          const body: MarketingContactResponse = {
            contact: toMarketingContactDto(contact),
          };
          marketingContactResponseSchema.parse(body);
          res.status(201).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  router.get(
    '/marketing/contacts/:id',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const contact = await marketing.getContact(pathId(req.params['id']));
          const body: MarketingContactResponse = {
            contact: toMarketingContactDto(contact),
          };
          marketingContactResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  router.patch(
    '/marketing/contacts/:id',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const parsed = updateMarketingContactRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError('At least one valid field is required.');
          }
          const contact = await marketing.updateContact(
            pathId(req.params['id']),
            parsed.data,
          );
          const body: MarketingContactResponse = {
            contact: toMarketingContactDto(contact),
          };
          marketingContactResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  // ── Admin campaigns ───────────────────────────────────────────────
  router.get(
    '/marketing/campaigns',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const campaigns = await marketing.listCampaigns();
          const body: MarketingCampaignListResponse = {
            campaigns: campaigns.map(toMarketingCampaignDto),
          };
          marketingCampaignListResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/marketing/campaigns',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const parsed = createMarketingCampaignRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid title, subject and body are required.',
            );
          }
          const campaign = await marketing.createCampaign({
            title: parsed.data.title,
            subject: parsed.data.subject,
            bodyText: parsed.data.bodyText,
            tagId: parsed.data.tagId ?? null,
            createdByUserId: req.user!.id,
          });
          const body: MarketingCampaignResponse = {
            campaign: toMarketingCampaignDto(campaign),
          };
          marketingCampaignResponseSchema.parse(body);
          res.status(201).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  router.patch(
    '/marketing/campaigns/:id',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const parsed = updateMarketingCampaignRequestSchema.safeParse(
            req.body,
          );
          if (!parsed.success) {
            throw new BadRequestError('At least one valid field is required.');
          }
          const campaign = await marketing.updateCampaign(
            pathId(req.params['id']),
            parsed.data,
          );
          const body: MarketingCampaignResponse = {
            campaign: toMarketingCampaignDto(campaign),
          };
          marketingCampaignResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  router.post(
    '/marketing/campaigns/:id/send',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const campaign = await marketing.sendCampaign(pathId(req.params['id']));
          const body: SendMarketingCampaignResponse = {
            campaign: toMarketingCampaignDto(campaign),
          };
          sendMarketingCampaignResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  router.post(
    '/marketing/campaigns/:id/prepare-blog-post',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const post = await marketing.prepareBlogPostFromCampaign(
            pathId(req.params['id']),
            req.user!.id,
          );
          const body: BlogPostResponse = {
            post: toBlogPostDto(
              post,
              await resolveBlogCoverUrl(objectStorage, post.coverStorageKey),
            ),
          };
          blogPostResponseSchema.parse(body);
          res.status(201).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  // ── Admin blog ────────────────────────────────────────────────────
  router.get(
    '/marketing/blog-posts',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const posts = await marketing.listBlogPosts();
          const body: BlogPostListResponse = {
            posts: await Promise.all(
              posts.map(async (post) =>
                toBlogPostDto(
                  post,
                  await resolveBlogCoverUrl(
                    objectStorage,
                    post.coverStorageKey,
                  ),
                ),
              ),
            ),
          };
          blogPostListResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          next(error);
        }
      })();
    },
  );

  router.post(
    '/marketing/blog-posts',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const parsed = createBlogPostRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid slug, title, excerpt and body are required.',
            );
          }
          const post = await marketing.createBlogPost({
            slug: parsed.data.slug,
            title: parsed.data.title,
            excerpt: parsed.data.excerpt,
            bodyMarkdown: parsed.data.bodyMarkdown,
            status: parsed.data.status,
            authorName: parsed.data.authorName,
            tagIds: parsed.data.tagIds ?? [],
            updatedByUserId: req.user!.id,
          });
          const body: BlogPostResponse = {
            post: toBlogPostDto(
              post,
              await resolveBlogCoverUrl(objectStorage, post.coverStorageKey),
            ),
          };
          blogPostResponseSchema.parse(body);
          res.status(201).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  router.patch(
    '/marketing/blog-posts/:id',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const parsed = updateBlogPostRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError('At least one valid field is required.');
          }
          const post = await marketing.updateBlogPost(pathId(req.params['id']), {
            ...parsed.data,
            updatedByUserId: req.user!.id,
          });
          const body: BlogPostResponse = {
            post: toBlogPostDto(
              post,
              await resolveBlogCoverUrl(objectStorage, post.coverStorageKey),
            ),
          };
          blogPostResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  router.post(
    '/marketing/blog-posts/:id/cover/upload',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          if (!objectStorage) {
            throw new BadRequestError('Object storage is not configured.');
          }
          const parsed = createBlogCoverUploadRequestSchema.safeParse(req.body);
          if (!parsed.success) {
            throw new BadRequestError(
              'Valid mimeType, sizeBytes and originalFilename are required.',
            );
          }
          const body: BlogCoverUploadResponse = await startBlogCoverUpload(
            marketingStore,
            objectStorage,
            {
              postId: pathId(req.params['id']),
              body: parsed.data,
            },
          );
          blogCoverUploadResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  router.post(
    '/marketing/blog-posts/:id/cover/complete',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          if (!objectStorage) {
            throw new BadRequestError('Object storage is not configured.');
          }
          const id = pathId(req.params['id']);
          await completeBlogCoverUpload(marketingStore, objectStorage, id);
          const post = await marketing.getBlogPost(id);
          const body: BlogPostResponse = {
            post: toBlogPostDto(
              post,
              await resolveBlogCoverUrl(objectStorage, post.coverStorageKey),
            ),
          };
          blogPostResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  router.delete(
    '/marketing/blog-posts/:id/cover',
    authenticate(authOptions),
    (req, res, next) => {
      void (async () => {
        try {
          assertDirectorOrSuperAdmin(req.user!);
          const id = pathId(req.params['id']);
          await clearBlogCover(marketingStore, objectStorage, id);
          const post = await marketing.getBlogPost(id);
          const body: BlogPostResponse = {
            post: toBlogPostDto(post, null),
          };
          blogPostResponseSchema.parse(body);
          res.status(200).json(body);
        } catch (error) {
          try {
            mapServiceError(error);
          } catch (mapped) {
            next(mapped);
          }
        }
      })();
    },
  );

  return router;
}

-- Marketing Mailchimp-lite + public blog (DECISIONS #72).
-- Shared tags for contacts, campaigns and blog posts.
-- Campaign delivery uses Resend but not the transactional Notification publisher.

CREATE TYPE "marketing_contact_status" AS ENUM ('SUBSCRIBED', 'UNSUBSCRIBED');
CREATE TYPE "marketing_campaign_status" AS ENUM ('DRAFT', 'SENT', 'FAILED');
CREATE TYPE "blog_post_status" AS ENUM ('DRAFT', 'PUBLISHED');

CREATE TABLE "marketing_tags" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_tags_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "marketing_tags_slug_key" ON "marketing_tags"("slug");

CREATE TABLE "marketing_contacts" (
    "id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "first_name" VARCHAR(80),
    "status" "marketing_contact_status" NOT NULL DEFAULT 'SUBSCRIBED',
    "consent_at" TIMESTAMPTZ(3) NOT NULL,
    "source" VARCHAR(120) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_contacts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "marketing_contacts_email_key" ON "marketing_contacts"("email");
CREATE INDEX "marketing_contacts_status_idx" ON "marketing_contacts"("status");

CREATE TABLE "marketing_contact_tags" (
    "contact_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "marketing_contact_tags_pkey" PRIMARY KEY ("contact_id","tag_id")
);

ALTER TABLE "marketing_contact_tags"
  ADD CONSTRAINT "marketing_contact_tags_contact_id_fkey"
    FOREIGN KEY ("contact_id") REFERENCES "marketing_contacts"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "marketing_contact_tags_tag_id_fkey"
    FOREIGN KEY ("tag_id") REFERENCES "marketing_tags"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "marketing_campaigns" (
    "id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "subject" VARCHAR(200) NOT NULL,
    "body_text" TEXT NOT NULL,
    "status" "marketing_campaign_status" NOT NULL DEFAULT 'DRAFT',
    "tag_id" UUID,
    "sent_at" TIMESTAMPTZ(3),
    "sent_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "last_error" VARCHAR(500),
    "created_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_campaigns_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "marketing_campaigns_status_created_at_idx"
  ON "marketing_campaigns"("status", "created_at" DESC);

ALTER TABLE "marketing_campaigns"
  ADD CONSTRAINT "marketing_campaigns_tag_id_fkey"
    FOREIGN KEY ("tag_id") REFERENCES "marketing_tags"("id")
    ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "marketing_campaigns_created_by_user_id_fkey"
    FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "blog_posts" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "excerpt" VARCHAR(500) NOT NULL,
    "body_markdown" TEXT NOT NULL,
    "status" "blog_post_status" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMPTZ(3),
    "updated_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_posts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "blog_posts_slug_key" ON "blog_posts"("slug");
CREATE INDEX "blog_posts_status_published_at_idx"
  ON "blog_posts"("status", "published_at" DESC);

ALTER TABLE "blog_posts"
  ADD CONSTRAINT "blog_posts_updated_by_user_id_fkey"
    FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "blog_post_tags" (
    "post_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blog_post_tags_pkey" PRIMARY KEY ("post_id","tag_id")
);

ALTER TABLE "blog_post_tags"
  ADD CONSTRAINT "blog_post_tags_post_id_fkey"
    FOREIGN KEY ("post_id") REFERENCES "blog_posts"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "blog_post_tags_tag_id_fkey"
    FOREIGN KEY ("tag_id") REFERENCES "marketing_tags"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed tags aligned with educational pills + newsletter.
INSERT INTO "marketing_tags" ("id", "slug", "name", "updated_at") VALUES
  (gen_random_uuid(), 'sindrome-del-impostor', 'Síndrome del impostor', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'ensena-a-debatir', 'Enseña a debatir', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'hablar-por-los-codos', 'Hablar por los codos', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'newsletter', 'Newsletter', CURRENT_TIMESTAMP);

-- Blog post cover (S3 key) + optional author display name.

ALTER TABLE "blog_posts"
  ADD COLUMN IF NOT EXISTS "cover_storage_key" VARCHAR(512);

ALTER TABLE "blog_posts"
  ADD COLUMN IF NOT EXISTS "author_name" VARCHAR(120);

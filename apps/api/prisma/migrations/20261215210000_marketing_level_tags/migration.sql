-- CEFR band tags for campaigns / blog / contacts (shared MarketingTag).
-- Idempotent: skip if slug already exists.

INSERT INTO "marketing_tags" ("id", "slug", "name", "updated_at")
SELECT gen_random_uuid(), v.slug, v.name, CURRENT_TIMESTAMP
FROM (
  VALUES
    ('nivel-a', 'Nivel A'),
    ('nivel-b', 'Nivel B'),
    ('nivel-c', 'Nivel C')
) AS v(slug, name)
WHERE NOT EXISTS (
  SELECT 1 FROM "marketing_tags" t WHERE t."slug" = v.slug
);

-- AMP-02: Teacher teaches N CEFR levels (join table). Backfill from teachers.level.

CREATE TABLE "teacher_cefr_levels" (
    "id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "level" VARCHAR(8) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "teacher_cefr_levels_pkey" PRIMARY KEY ("id")
);

INSERT INTO "teacher_cefr_levels" ("id", "teacher_id", "level", "created_at")
SELECT gen_random_uuid(), "id", "level", CURRENT_TIMESTAMP
FROM "teachers"
WHERE "level" IS NOT NULL AND btrim("level") <> '';

CREATE UNIQUE INDEX "teacher_cefr_levels_teacher_id_level_key" ON "teacher_cefr_levels"("teacher_id", "level");

CREATE INDEX "teacher_cefr_levels_level_idx" ON "teacher_cefr_levels"("level");

ALTER TABLE "teacher_cefr_levels" ADD CONSTRAINT "teacher_cefr_levels_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "teachers" DROP COLUMN "level";

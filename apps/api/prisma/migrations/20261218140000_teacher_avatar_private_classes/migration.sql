-- Teacher avatar (S3 key) + private-class offers / availability / bookings (AMP-06).

ALTER TABLE "teachers"
  ADD COLUMN IF NOT EXISTS "avatar_storage_key" VARCHAR(512);

CREATE TABLE IF NOT EXISTS "teacher_private_offers" (
  "id" UUID NOT NULL,
  "teacher_id" UUID NOT NULL,
  "course_id" UUID NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "description" VARCHAR(500),
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "teacher_private_offers_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "teacher_private_offers_teacher_course_uidx"
  ON "teacher_private_offers" ("teacher_id", "course_id");
CREATE INDEX IF NOT EXISTS "teacher_private_offers_teacher_id_idx"
  ON "teacher_private_offers" ("teacher_id");
CREATE INDEX IF NOT EXISTS "teacher_private_offers_course_id_idx"
  ON "teacher_private_offers" ("course_id");
CREATE INDEX IF NOT EXISTS "teacher_private_offers_is_active_idx"
  ON "teacher_private_offers" ("is_active");

ALTER TABLE "teacher_private_offers"
  ADD CONSTRAINT "teacher_private_offers_teacher_id_fkey"
  FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "teacher_private_offers"
  ADD CONSTRAINT "teacher_private_offers_course_id_fkey"
  FOREIGN KEY ("course_id") REFERENCES "courses"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- Weekly availability windows (day_of_week 0=Sunday … 6=Saturday, times as HH:mm UTC minutes).
CREATE TABLE IF NOT EXISTS "teacher_availability_windows" (
  "id" UUID NOT NULL,
  "teacher_id" UUID NOT NULL,
  "day_of_week" INTEGER NOT NULL,
  "start_minute" INTEGER NOT NULL,
  "end_minute" INTEGER NOT NULL,
  "timezone" VARCHAR(64) NOT NULL DEFAULT 'UTC',
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "teacher_availability_windows_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "teacher_availability_windows_day_check"
    CHECK ("day_of_week" >= 0 AND "day_of_week" <= 6),
  CONSTRAINT "teacher_availability_windows_minutes_check"
    CHECK (
      "start_minute" >= 0 AND "start_minute" < 1440
      AND "end_minute" > "start_minute" AND "end_minute" <= 1440
    )
);

CREATE INDEX IF NOT EXISTS "teacher_availability_windows_teacher_id_idx"
  ON "teacher_availability_windows" ("teacher_id");
CREATE INDEX IF NOT EXISTS "teacher_availability_windows_active_idx"
  ON "teacher_availability_windows" ("teacher_id", "is_active");

ALTER TABLE "teacher_availability_windows"
  ADD CONSTRAINT "teacher_availability_windows_teacher_id_fkey"
  FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "private_class_bookings" (
  "id" UUID NOT NULL,
  "student_id" UUID NOT NULL,
  "offer_id" UUID NOT NULL,
  "teacher_id" UUID NOT NULL,
  "starts_at" TIMESTAMPTZ(3) NOT NULL,
  "ends_at" TIMESTAMPTZ(3) NOT NULL,
  "status" VARCHAR(32) NOT NULL DEFAULT 'PENDING_PAYMENT',
  "group_id" UUID,
  "class_session_id" UUID,
  "charge_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "private_class_bookings_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "private_class_bookings_student_id_idx"
  ON "private_class_bookings" ("student_id");
CREATE INDEX IF NOT EXISTS "private_class_bookings_offer_id_idx"
  ON "private_class_bookings" ("offer_id");
CREATE INDEX IF NOT EXISTS "private_class_bookings_teacher_id_idx"
  ON "private_class_bookings" ("teacher_id");
CREATE INDEX IF NOT EXISTS "private_class_bookings_status_idx"
  ON "private_class_bookings" ("status");
CREATE UNIQUE INDEX IF NOT EXISTS "private_class_bookings_class_session_uidx"
  ON "private_class_bookings" ("class_session_id")
  WHERE "class_session_id" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "private_class_bookings_charge_uidx"
  ON "private_class_bookings" ("charge_id")
  WHERE "charge_id" IS NOT NULL;

ALTER TABLE "private_class_bookings"
  ADD CONSTRAINT "private_class_bookings_student_id_fkey"
  FOREIGN KEY ("student_id") REFERENCES "students"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "private_class_bookings"
  ADD CONSTRAINT "private_class_bookings_offer_id_fkey"
  FOREIGN KEY ("offer_id") REFERENCES "teacher_private_offers"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "private_class_bookings"
  ADD CONSTRAINT "private_class_bookings_teacher_id_fkey"
  FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "private_class_bookings"
  ADD CONSTRAINT "private_class_bookings_group_id_fkey"
  FOREIGN KEY ("group_id") REFERENCES "groups"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "private_class_bookings"
  ADD CONSTRAINT "private_class_bookings_class_session_id_fkey"
  FOREIGN KEY ("class_session_id") REFERENCES "class_sessions"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "private_class_bookings"
  ADD CONSTRAINT "private_class_bookings_charge_id_fkey"
  FOREIGN KEY ("charge_id") REFERENCES "charges"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

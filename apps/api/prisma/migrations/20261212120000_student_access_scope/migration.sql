-- S11-MEM-04 (#66): commercial access scope on Student, independent of
-- users.is_active. Additive; existing students stay FULL (no lockout).

CREATE TYPE "student_access_scope" AS ENUM ('FULL', 'MEMBERSHIP_ONLY');

ALTER TABLE "students"
  ADD COLUMN "access_scope" "student_access_scope" NOT NULL DEFAULT 'FULL';

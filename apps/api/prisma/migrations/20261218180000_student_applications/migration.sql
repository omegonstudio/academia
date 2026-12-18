-- Public /registro intake before staff creates User+Student.

CREATE TYPE "student_application_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE "student_applications" (
    "id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "first_name" VARCHAR(80) NOT NULL,
    "last_name" VARCHAR(80) NOT NULL,
    "self_reported_level" VARCHAR(8),
    "goals" VARCHAR(2000),
    "status" "student_application_status" NOT NULL DEFAULT 'PENDING',
    "assigned_level" VARCHAR(8),
    "assigned_teacher_id" UUID,
    "student_id" UUID,
    "review_notes" VARCHAR(2000),
    "reviewed_by_user_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_applications_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "student_applications_status_created_at_idx" ON "student_applications"("status", "created_at" DESC);
CREATE INDEX "student_applications_email_idx" ON "student_applications"("email");

ALTER TABLE "student_applications" ADD CONSTRAINT "student_applications_assigned_teacher_id_fkey" FOREIGN KEY ("assigned_teacher_id") REFERENCES "teachers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "student_applications" ADD CONSTRAINT "student_applications_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "student_applications" ADD CONSTRAINT "student_applications_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

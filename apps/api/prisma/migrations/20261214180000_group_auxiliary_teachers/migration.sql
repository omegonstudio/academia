-- AMP-01: auxiliary teachers on groups (principal stays groups.teacher_id).

CREATE TABLE "group_auxiliary_teachers" (
    "id" UUID NOT NULL,
    "group_id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "group_auxiliary_teachers_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "group_auxiliary_teachers_group_id_teacher_id_key" ON "group_auxiliary_teachers"("group_id", "teacher_id");

CREATE INDEX "group_auxiliary_teachers_teacher_id_idx" ON "group_auxiliary_teachers"("teacher_id");

ALTER TABLE "group_auxiliary_teachers" ADD CONSTRAINT "group_auxiliary_teachers_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "group_auxiliary_teachers" ADD CONSTRAINT "group_auxiliary_teachers_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

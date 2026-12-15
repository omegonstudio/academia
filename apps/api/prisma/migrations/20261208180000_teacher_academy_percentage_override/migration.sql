-- Per-teacher academy revenue-split override (#55). null = academy global.
ALTER TABLE "teachers"
ADD COLUMN "academy_percentage_override" INTEGER;

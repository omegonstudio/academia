-- Administrative HR profile with optional fixed salary (#55). No Finance settlement.
CREATE TABLE "administrative_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "first_name" VARCHAR(80) NOT NULL,
    "last_name" VARCHAR(80) NOT NULL,
    "salary_amount_minor" BIGINT,
    "salary_currency" "finance_currency",
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "administrative_profiles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "administrative_profiles_user_id_key" ON "administrative_profiles"("user_id");
CREATE INDEX "administrative_profiles_is_active_idx" ON "administrative_profiles"("is_active");
CREATE INDEX "administrative_profiles_last_name_first_name_idx" ON "administrative_profiles"("last_name", "first_name");

ALTER TABLE "administrative_profiles"
ADD CONSTRAINT "administrative_profiles_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

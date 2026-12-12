-- S11-MEM-02 (#65): Nivel Plata membership catalog + subscription shell.
-- Additive only. Subscriptions/Charge link are unused by the API until MEM-05.

CREATE TYPE "membership_billing_period" AS ENUM ('MONTH', 'QUARTER', 'YEAR');

CREATE TYPE "membership_subscription_status" AS ENUM (
  'PENDING_PAYMENT',
  'ACTIVE',
  'PAST_DUE',
  'PAUSED',
  'CANCELLED',
  'EXPIRED'
);

CREATE TABLE "membership_plans" (
    "id" UUID NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "billing_period" "membership_billing_period" NOT NULL,
    "amount_minor" BIGINT NOT NULL,
    "currency" "finance_currency" NOT NULL DEFAULT 'EUR',
    "monthly_equivalent_minor" BIGINT,
    "savings_percent" INTEGER,
    "highlights" JSONB NOT NULL DEFAULT '[]',
    "is_recommended" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "membership_plans_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "membership_plans_code_key" ON "membership_plans"("code");
CREATE INDEX "membership_plans_is_active_sort_order_idx"
  ON "membership_plans"("is_active", "sort_order");

ALTER TABLE "membership_plans"
  ADD CONSTRAINT "membership_plans_amount_positive_check"
    CHECK ("amount_minor" > 0),
  ADD CONSTRAINT "membership_plans_monthly_equivalent_positive_check"
    CHECK ("monthly_equivalent_minor" IS NULL OR "monthly_equivalent_minor" > 0),
  ADD CONSTRAINT "membership_plans_savings_percent_range_check"
    CHECK ("savings_percent" IS NULL OR ("savings_percent" >= 0 AND "savings_percent" <= 100));

-- At most one recommended plan at a time.
CREATE UNIQUE INDEX "membership_plans_one_recommended_idx"
  ON "membership_plans"("is_recommended")
  WHERE "is_recommended" = true;

CREATE TABLE "membership_subscriptions" (
    "id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "status" "membership_subscription_status" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "frozen_plan_code" VARCHAR(32) NOT NULL,
    "frozen_plan_name" VARCHAR(80) NOT NULL,
    "frozen_billing_period" "membership_billing_period" NOT NULL,
    "frozen_amount_minor" BIGINT NOT NULL,
    "frozen_currency" "finance_currency" NOT NULL,
    "frozen_highlights" JSONB NOT NULL DEFAULT '[]',
    "frozen_benefits" JSONB NOT NULL DEFAULT '[]',
    "current_period_start" TIMESTAMP(3),
    "current_period_end" TIMESTAMP(3),
    "activated_at" TIMESTAMP(3),
    "paused_at" TIMESTAMP(3),
    "paused_until" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "membership_subscriptions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "membership_subscriptions_student_id_status_idx"
  ON "membership_subscriptions"("student_id", "status");
CREATE INDEX "membership_subscriptions_plan_id_idx"
  ON "membership_subscriptions"("plan_id");

ALTER TABLE "membership_subscriptions"
  ADD CONSTRAINT "membership_subscriptions_frozen_amount_positive_check"
    CHECK ("frozen_amount_minor" > 0);

-- At most one non-terminal subscription per student (#65).
CREATE UNIQUE INDEX "membership_subscriptions_one_open_per_student_idx"
  ON "membership_subscriptions"("student_id")
  WHERE "status" IN ('PENDING_PAYMENT', 'ACTIVE', 'PAST_DUE', 'PAUSED');

ALTER TABLE "membership_subscriptions"
  ADD CONSTRAINT "membership_subscriptions_student_id_fkey"
    FOREIGN KEY ("student_id") REFERENCES "students"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "membership_subscriptions_plan_id_fkey"
    FOREIGN KEY ("plan_id") REFERENCES "membership_plans"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "charges" ADD COLUMN "subscription_id" UUID;

CREATE INDEX "charges_subscription_id_idx" ON "charges"("subscription_id");

ALTER TABLE "charges"
  ADD CONSTRAINT "charges_subscription_id_fkey"
    FOREIGN KEY ("subscription_id") REFERENCES "membership_subscriptions"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

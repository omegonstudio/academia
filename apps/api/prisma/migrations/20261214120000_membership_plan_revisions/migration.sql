-- S11-MEM-06 (#65): append-only history of the live membership plan catalog.
-- Additive only. Not a second price table: checkout keeps reading
-- "membership_plans"; subscriptions keep their own frozen fields.

CREATE TABLE "membership_plan_revisions" (
    "id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "billing_period" "membership_billing_period" NOT NULL,
    "amount_minor" BIGINT NOT NULL,
    "currency" "finance_currency" NOT NULL,
    "monthly_equivalent_minor" BIGINT,
    "savings_percent" INTEGER,
    "highlights" JSONB NOT NULL DEFAULT '[]',
    "changed_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "membership_plan_revisions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "membership_plan_revisions_plan_id_created_at_idx"
  ON "membership_plan_revisions"("plan_id", "created_at");

ALTER TABLE "membership_plan_revisions"
  ADD CONSTRAINT "membership_plan_revisions_amount_positive_check"
    CHECK ("amount_minor" > 0),
  ADD CONSTRAINT "membership_plan_revisions_plan_id_fkey"
    FOREIGN KEY ("plan_id") REFERENCES "membership_plans"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "membership_plan_revisions_changed_by_user_id_fkey"
    FOREIGN KEY ("changed_by_user_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- Append-only: history rows can never be edited or removed.
CREATE FUNCTION "membership_plan_revisions_append_only"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'membership_plan_revisions is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "membership_plan_revisions_no_update_delete"
  BEFORE UPDATE OR DELETE ON "membership_plan_revisions"
  FOR EACH ROW EXECUTE FUNCTION "membership_plan_revisions_append_only"();

-- Backfill: one initial revision per existing plan (current live values).
-- Timestamped at plan creation so the timeline starts where the plan did.
INSERT INTO "membership_plan_revisions" (
  "id", "plan_id", "name", "billing_period", "amount_minor", "currency",
  "monthly_equivalent_minor", "savings_percent", "highlights",
  "changed_by_user_id", "created_at"
)
SELECT
  gen_random_uuid(), p."id", p."name", p."billing_period", p."amount_minor",
  p."currency", p."monthly_equivalent_minor", p."savings_percent",
  p."highlights", NULL, p."created_at"
FROM "membership_plans" p;

-- S11-MEM-05: allow Charge rows whose commercial unit is a membership
-- subscription (#65). Extends charges_commercial_unit_check without rewriting
-- existing ONE_TO_ONE / GROUP_120 rows.

ALTER TABLE "charges" DROP CONSTRAINT "charges_commercial_unit_check";

ALTER TABLE "charges"
  ADD CONSTRAINT "charges_commercial_unit_check"
  CHECK (
    (
      "class_session_id" IS NOT NULL
      AND "enrollment_id" IS NULL
      AND "period_start" IS NULL
      AND "period_end" IS NULL
      AND "subscription_id" IS NULL
    )
    OR
    (
      "enrollment_id" IS NOT NULL
      AND "period_start" IS NOT NULL
      AND "period_end" IS NOT NULL
      AND "class_session_id" IS NULL
      AND "subscription_id" IS NULL
      AND "period_start" < "period_end"
    )
    OR
    (
      "subscription_id" IS NOT NULL
      AND "class_session_id" IS NULL
      AND "enrollment_id" IS NULL
      AND "online_course_id" IS NULL
      AND "online_course_access_id" IS NULL
      AND "period_start" IS NOT NULL
      AND "period_end" IS NOT NULL
      AND "period_start" < "period_end"
    )
  );

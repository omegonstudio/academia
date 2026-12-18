-- Academy-configurable cancellation notice window (default 48h = 2 days).
-- Used when a class is cancelled: ≥ notice → cancel OPEN charge; < notice → keep charge.

ALTER TABLE "academy_finance_settings"
  ADD COLUMN "class_cancellation_notice_hours" INTEGER NOT NULL DEFAULT 48;

ALTER TABLE "academy_finance_settings"
  ADD CONSTRAINT "academy_finance_settings_notice_hours_check"
  CHECK ("class_cancellation_notice_hours" >= 1 AND "class_cancellation_notice_hours" <= 720);

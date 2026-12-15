-- S10-TZ-01: optional per-user IANA timezone preference.
ALTER TABLE "users" ADD COLUMN "timezone" VARCHAR(64);

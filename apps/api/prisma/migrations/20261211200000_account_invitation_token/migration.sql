-- S10-AUTH-02: single-use account activation invite tokens (hash only).
CREATE TABLE "account_invitation_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "account_invitation_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "account_invitation_tokens_token_hash_key" ON "account_invitation_tokens"("token_hash");
CREATE INDEX "account_invitation_tokens_user_id_created_at_idx" ON "account_invitation_tokens"("user_id", "created_at");
CREATE INDEX "account_invitation_tokens_expires_at_idx" ON "account_invitation_tokens"("expires_at");

ALTER TABLE "account_invitation_tokens"
ADD CONSTRAINT "account_invitation_tokens_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

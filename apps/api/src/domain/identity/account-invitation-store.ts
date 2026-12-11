export interface AccountInvitationTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

/**
 * Persistence for single-use account activation tokens (S10-AUTH-02).
 * Only SHA-256 hashes are stored — never the raw email token.
 */
export interface AccountInvitationStore {
  create(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<AccountInvitationTokenRecord>;
  findByTokenHash(
    tokenHash: string,
  ): Promise<AccountInvitationTokenRecord | null>;
  markUsed(id: string, usedAt: Date): Promise<void>;
  /** Marks every unused invite for the user as used (invalidate prior). */
  invalidateUnusedForUser(userId: string, usedAt: Date): Promise<void>;
}

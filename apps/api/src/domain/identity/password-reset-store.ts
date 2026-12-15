export interface PasswordResetTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

export interface PasswordResetStore {
  /** Invalidate every unused token for this user (request + successful reset). */
  invalidateUnusedForUser(userId: string, at: Date): Promise<void>;
  create(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<PasswordResetTokenRecord>;
  findByTokenHash(
    tokenHash: string,
  ): Promise<PasswordResetTokenRecord | null>;
  markUsed(id: string, at: Date): Promise<void>;
}

/**
 * Executable wrapper for identity bootstraps (SuperAdmin + Director).
 *
 * Invoked by the container entrypoint after migrations have been applied.
 * Separated from `bootstrap.ts` so importing the logic never starts a process
 * or opens a connection.
 */
import { parseEnv } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { createPrismaClient } from '../lib/prisma.js';
import { createPrismaMembershipStore } from '../domain/membership/prisma-membership-store.js';
import { ensureDefaultPlans } from '../domain/membership/membership-service.js';
import { createPrismaMarketingStore } from '../domain/marketing/prisma-marketing-store.js';
import { DEFAULT_MARKETING_TAGS } from '../domain/marketing/marketing-types.js';
import { bootstrapDirector, bootstrapSuperAdmin } from './bootstrap.js';

async function main(): Promise<void> {
  const env = parseEnv();
  const database = createPrismaClient(env.DATABASE_URL);

  try {
    await bootstrapSuperAdmin(database, {
      email: env.SUPERADMIN_EMAIL,
      password: env.SUPERADMIN_PASSWORD,
    });
    await bootstrapDirector(database, {
      email: env.DIRECTOR_EMAIL,
      password: env.DIRECTOR_PASSWORD,
    });
    // Nivel Plata catalog defaults (S11-MEM-02); create-if-missing only.
    const created = await ensureDefaultPlans(
      createPrismaMembershipStore(database),
    );
    logger.info({ created }, 'Membership default plans ensured');
    const tags = await createPrismaMarketingStore(database).ensureDefaultTags(
      DEFAULT_MARKETING_TAGS,
    );
    logger.info({ count: tags.length }, 'Marketing default tags ensured');
  } finally {
    await database.$disconnect();
  }
}

main().catch((error: unknown) => {
  logger.fatal({ err: error }, 'Identity bootstrap failed');
  process.exit(1);
});

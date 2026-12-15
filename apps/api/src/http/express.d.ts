import type { SessionUser } from '@academia/shared';

declare module 'express-serve-static-core' {
  interface Request {
    /**
     * Set only by the `authenticate` middleware after verifying the session
     * cookie against the database. Never populated from client input.
     */
    user?: SessionUser;
    /**
     * Set only by `cronSecretGate` when `x-cron-secret` matched the configured
     * scheduler secret. Scoped to routes that opt in; never client-settable.
     */
    cronAuthenticated?: boolean;
  }
}

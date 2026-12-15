import { describe, expect, it } from 'vitest';
import {
  describeDatabaseUrlProblem,
  evaluateConfiguration,
  isObjectStorageConfigured,
  parseEnv,
  type Env,
} from './env.js';

const VALID_SECRET = 'a'.repeat(32);

function baseEnv(): NodeJS.ProcessEnv {
  return {
    DATABASE_URL: 'postgresql://user:pw@db:5432/academia_test?schema=public',
    AUTH_SECRET: VALID_SECRET,
    S3_ENDPOINT: 'http://127.0.0.1:9000',
    S3_BUCKET: 'academia-materials',
    S3_REGION: 'us-east-1',
    S3_ACCESS_KEY: 'academia-dev-access-key',
    S3_SECRET_KEY: 'academia-dev-secret-key',
    S3_FORCE_PATH_STYLE: 'true',
  };
}

describe('parseEnv', () => {
  it('applies documented defaults', () => {
    const env = parseEnv(baseEnv());

    expect(env.NODE_ENV).toBe('development');
    expect(env.API_PORT).toBe(4000);
    expect(env.AUTH_SESSION_TTL).toBe(604_800);
    expect(env.LOAD_SEED_DATA).toBe(false);
    expect(env.SUPERADMIN_EMAIL).toBe('omegon.info@gmail.com');
    expect(env.DIRECTOR_EMAIL).toBe('saragarfu@gmail.com');
    expect(env.ACADEMY_TIMEZONE).toBe('America/Argentina/Buenos_Aires');
    expect(env.API_DOCS_ENABLED).toBeUndefined();
    expect(env.S3_BUCKET).toBe('academia-materials');
    expect(env.S3_FORCE_PATH_STYLE).toBe(true);
    expect(env.MATERIAL_MAX_PDF_BYTES).toBe(20 * 1024 * 1024);
    expect(env.MATERIAL_MAX_IMAGE_BYTES).toBe(5 * 1024 * 1024);
    expect(env.MATERIAL_MAX_AUDIO_BYTES).toBe(30 * 1024 * 1024);
    expect(env.MATERIAL_UPLOAD_URL_TTL_SECONDS).toBe(900);
    expect(env.MATERIAL_DOWNLOAD_URL_TTL_SECONDS).toBe(120);
  });

  it('treats MEMBERSHIP_LAPSE_CRON_SECRET as optional and requires 32+ chars when set', () => {
    expect(parseEnv(baseEnv()).MEMBERSHIP_LAPSE_CRON_SECRET).toBeUndefined();
    expect(
      parseEnv({ ...baseEnv(), MEMBERSHIP_LAPSE_CRON_SECRET: '' })
        .MEMBERSHIP_LAPSE_CRON_SECRET,
    ).toBeUndefined();
    expect(
      parseEnv({ ...baseEnv(), MEMBERSHIP_LAPSE_CRON_SECRET: 'c'.repeat(32) })
        .MEMBERSHIP_LAPSE_CRON_SECRET,
    ).toBe('c'.repeat(32));
    const short = 'secret-value-too-short';
    expect(() =>
      parseEnv({ ...baseEnv(), MEMBERSHIP_LAPSE_CRON_SECRET: short }),
    ).toThrow(/MEMBERSHIP_LAPSE_CRON_SECRET/);
    try {
      parseEnv({ ...baseEnv(), MEMBERSHIP_LAPSE_CRON_SECRET: short });
    } catch (error) {
      expect(String(error)).not.toContain(short);
    }
  });

  it('parses an explicit API_DOCS_ENABLED flag', () => {
    expect(
      parseEnv({ ...baseEnv(), API_DOCS_ENABLED: 'true' }).API_DOCS_ENABLED,
    ).toBe(true);
    expect(
      parseEnv({ ...baseEnv(), API_DOCS_ENABLED: 'false' }).API_DOCS_ENABLED,
    ).toBe(false);
  });

  it('accepts an explicit ACADEMY_TIMEZONE override', () => {
    const env = parseEnv({
      ...baseEnv(),
      ACADEMY_TIMEZONE: 'America/Santiago',
    });
    expect(env.ACADEMY_TIMEZONE).toBe('America/Santiago');
  });

  it('rejects an invalid ACADEMY_TIMEZONE', () => {
    expect(() =>
      parseEnv({ ...baseEnv(), ACADEMY_TIMEZONE: '-03:00' }),
    ).toThrow(/ACADEMY_TIMEZONE/);
  });

  it('coerces numeric and boolean strings', () => {
    const env = parseEnv({
      ...baseEnv(),
      API_PORT: '8080',
      LOAD_SEED_DATA: 'true',
    });

    expect(env.API_PORT).toBe(8080);
    expect(env.LOAD_SEED_DATA).toBe(true);
  });

  it('rejects a missing DATABASE_URL', () => {
    expect(() => parseEnv({ AUTH_SECRET: VALID_SECRET })).toThrow(/DATABASE_URL/);
  });

  it('rejects an AUTH_SECRET below 32 characters', () => {
    expect(() => parseEnv({ ...baseEnv(), AUTH_SECRET: 'short' })).toThrow(
      /AUTH_SECRET/,
    );
  });

  it('allows boot without S3 credentials (hosted DEV without materials)', () => {
    const env = parseEnv({
      DATABASE_URL: 'postgresql://user:pw@db:5432/academia_test?schema=public',
      AUTH_SECRET: VALID_SECRET,
    });
    expect(isObjectStorageConfigured(env)).toBe(false);
    expect(env.S3_ENDPOINT).toBe('');
    expect(env.S3_BUCKET).toBe('');
  });

  it('rejects an invalid S3_ENDPOINT when provided', () => {
    expect(() =>
      parseEnv({ ...baseEnv(), S3_ENDPOINT: 'not-a-url' }),
    ).toThrow(/S3_ENDPOINT/);
  });

  it('rejects an out-of-range port', () => {
    expect(() => parseEnv({ ...baseEnv(), API_PORT: '70000' })).toThrow(
      /API_PORT/,
    );
  });

  it('never includes a secret value in the error message', () => {
    const secret = 'super-secret-value-that-is-long-enough-x';

    try {
      parseEnv({ ...baseEnv(), AUTH_SECRET: secret, API_PORT: 'not-a-port' });
      expect.unreachable('parseEnv should have thrown');
    } catch (error) {
      expect((error as Error).message).not.toContain(secret);
    }
  });
});

describe('describeDatabaseUrlProblem', () => {
  it.each([
    ['a plain URL', 'postgresql://user:abc123@db:5432/academia?schema=public'],
    ['the postgres:// alias', 'postgres://user:abc123@db:5432/academia'],
    ['no explicit port', 'postgresql://user:abc123@db/academia'],
    ['a percent-encoded password', 'postgresql://user:a%2Bb%3D%2Fc@db:5432/academia'],
    // Verified against pg-connection-string: these round-trip correctly
    // unencoded, so rejecting them would refuse a working connection string.
    ['an unencoded plus', 'postgresql://user:ab+cd@db:5432/academia'],
    ['an unencoded equals', 'postgresql://user:abcd==@db:5432/academia'],
  ])('accepts %s', (_label, url) => {
    expect(describeDatabaseUrlProblem(url)).toBeNull();
  });

  it('rejects an unencoded slash, which makes the URL unparseable', () => {
    expect(
      describeDatabaseUrlProblem('postgresql://user:ab/cd@db:5432/academia'),
    ).toMatch(/%2F/);
  });

  it('rejects a non-PostgreSQL scheme', () => {
    expect(describeDatabaseUrlProblem('mysql://user:pw@db:3306/academia')).toMatch(
      /postgresql/,
    );
  });

  it('rejects a URL with no host', () => {
    expect(describeDatabaseUrlProblem('postgresql:///academia')).toMatch(/host/);
  });

  it('is enforced by the environment schema', () => {
    expect(() =>
      parseEnv({
        ...baseEnv(),
        DATABASE_URL: 'postgresql://user:ab/cd@db:5432/academia',
      }),
    ).toThrow(/DATABASE_URL/);
  });
});

describe('evaluateConfiguration', () => {
  const productionEnv = (overrides: Partial<Env> = {}): Env => ({
    ...parseEnv({
      ...baseEnv(),
      NODE_ENV: 'production',
      ACADEMIA_ENV: 'production',
    }),
    ...overrides,
  });

  const qaHostedEnv = (overrides: Partial<Env> = {}): Env => ({
    ...parseEnv({
      ...baseEnv(),
      NODE_ENV: 'production',
      ACADEMIA_ENV: 'qa',
      S3_ENDPOINT: '',
      S3_BUCKET: '',
      S3_ACCESS_KEY: '',
      S3_SECRET_KEY: '',
    }),
    ...overrides,
  });

  it('accepts a valid production configuration', () => {
    expect(
      evaluateConfiguration(
        productionEnv({
          S3_ACCESS_KEY: 'prod-spaces-access-key',
          S3_SECRET_KEY: 'prod-spaces-secret-key-value',
        }),
      ),
    ).toEqual([]);
  });

  it('flags the development sample secret in production', () => {
    const issues = evaluateConfiguration(
      productionEnv({
        AUTH_SECRET: 'development-only-secret-change-me-32-chars-min',
        S3_ACCESS_KEY: 'prod-spaces-access-key',
        S3_SECRET_KEY: 'prod-spaces-secret-key-value',
      }),
    );

    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatch(/AUTH_SECRET/);
  });

  it('flags development seed data in production', () => {
    const issues = evaluateConfiguration(
      productionEnv({
        LOAD_SEED_DATA: true,
        S3_ACCESS_KEY: 'prod-spaces-access-key',
        S3_SECRET_KEY: 'prod-spaces-secret-key-value',
      }),
    );

    expect(issues).toContainEqual(expect.stringMatching(/LOAD_SEED_DATA/));
  });

  it('flags development S3 sample credentials in production', () => {
    const issues = evaluateConfiguration(productionEnv());
    expect(issues.some((issue) => /S3 credentials/.test(issue))).toBe(true);
  });

  it('allows production without S3 (materials omitted)', () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      ACADEMIA_ENV: 'production',
      DATABASE_URL: 'postgresql://user:pw@db:5432/academia_test?schema=public',
      AUTH_SECRET: VALID_SECRET,
    });
    expect(evaluateConfiguration(env)).toEqual([]);
    expect(isObjectStorageConfigured(env)).toBe(false);
  });

  it('allows Stripe test keys on hosted QA (NODE_ENV=production, ACADEMIA_ENV=qa)', () => {
    const issues = evaluateConfiguration(
      qaHostedEnv({
        STRIPE_SECRET_KEY: 'sk_test_qa-example-key',
        STRIPE_WEBHOOK_SECRET: 'whsec_qa-example',
      }),
    );
    expect(issues.some((issue) => /STRIPE_SECRET_KEY must be a live/.test(issue))).toBe(
      false,
    );
  });

  it('allows Mercado Pago sandbox tokens on hosted QA', () => {
    const issues = evaluateConfiguration(
      qaHostedEnv({
        MERCADOPAGO_ACCESS_TOKEN: 'TEST-qa-sandbox-token',
        MERCADOPAGO_WEBHOOK_SECRET: 'mp-qa-webhook',
      }),
    );
    expect(
      issues.some((issue) => /MERCADOPAGO_ACCESS_TOKEN looks like a sandbox/.test(issue)),
    ).toBe(false);
  });

  it('rejects Stripe test keys when ACADEMIA_ENV=production', () => {
    const issues = evaluateConfiguration(
      productionEnv({
        S3_ACCESS_KEY: 'prod-spaces-access-key',
        S3_SECRET_KEY: 'prod-spaces-secret-key-value',
        STRIPE_SECRET_KEY: 'sk_test_should-fail',
        STRIPE_WEBHOOK_SECRET: 'whsec_example',
      }),
    );
    expect(issues.some((issue) => /STRIPE_SECRET_KEY must be a live/.test(issue))).toBe(
      true,
    );
  });

  it('flags incomplete S3 configuration', () => {
    const issues = evaluateConfiguration(
      parseEnv({
        ...baseEnv(),
        S3_ENDPOINT: 'http://127.0.0.1:9000',
        S3_BUCKET: '',
        S3_ACCESS_KEY: '',
        S3_SECRET_KEY: '',
      }),
    );
    expect(issues.some((issue) => /Object storage requires/.test(issue))).toBe(
      true,
    );
  });

  it('tolerates the sample secret outside production', () => {
    const env = parseEnv({
      ...baseEnv(),
      AUTH_SECRET: 'development-only-secret-change-me-32-chars-min',
    });

    expect(evaluateConfiguration(env)).toEqual([]);
  });

  it('requires Mercado Pago webhook secret when token is set in production', () => {
    const issues = evaluateConfiguration(
      productionEnv({
        S3_ACCESS_KEY: 'prod-spaces-access-key',
        S3_SECRET_KEY: 'prod-spaces-secret-key-value',
        MERCADOPAGO_ACCESS_TOKEN: 'APP_USR-production-example',
        MERCADOPAGO_WEBHOOK_SECRET: '',
      }),
    );
    expect(issues.some((issue) => /MERCADOPAGO_WEBHOOK_SECRET/.test(issue))).toBe(
      true,
    );
  });

  it('requires Stripe webhook secret when secret key is set in production', () => {
    const issues = evaluateConfiguration(
      productionEnv({
        S3_ACCESS_KEY: 'prod-spaces-access-key',
        S3_SECRET_KEY: 'prod-spaces-secret-key-value',
        STRIPE_SECRET_KEY: 'sk_live_production-example-key',
        STRIPE_WEBHOOK_SECRET: '',
      }),
    );
    expect(issues.some((issue) => /STRIPE_WEBHOOK_SECRET/.test(issue))).toBe(
      true,
    );
  });

  it('allows production Stripe when webhook secret is set', () => {
    const issues = evaluateConfiguration(
      productionEnv({
        S3_ACCESS_KEY: 'prod-spaces-access-key',
        S3_SECRET_KEY: 'prod-spaces-secret-key-value',
        STRIPE_SECRET_KEY: 'sk_live_production-example-key',
        STRIPE_WEBHOOK_SECRET: 'whsec_production-example',
      }),
    );
    expect(issues.some((issue) => /STRIPE_WEBHOOK_SECRET/.test(issue))).toBe(
      false,
    );
  });

  it('does not require Stripe webhook secret outside production', () => {
    const issues = evaluateConfiguration(
      parseEnv({
        ...baseEnv(),
        STRIPE_SECRET_KEY: 'sk_test_local-example',
        STRIPE_WEBHOOK_SECRET: '',
      }),
    );
    expect(issues.some((issue) => /STRIPE_WEBHOOK_SECRET/.test(issue))).toBe(
      false,
    );
  });
});

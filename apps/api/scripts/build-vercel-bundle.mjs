#!/usr/bin/env node
/**
 * Build a CommonJS Fluid entry for Vercel.
 *
 * The Express/Fluid packager flattens the entry to `/var/task/server.js` and
 * loads it as CommonJS. Our TypeScript build is ESM, so we emit a CJS bundle
 * that inlines local source and leaves heavy native deps external.
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(__dirname, '..');
const esbuild = require(path.resolve(apiRoot, '../../node_modules/esbuild'));

const result = await esbuild.build({
  absWorkingDir: apiRoot,
  entryPoints: [path.join(apiRoot, 'src/node-listen.ts')],
  outfile: path.join(apiRoot, 'vercel-bundle.cjs'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  sourcemap: false,
  logLevel: 'info',
  // Prisma generated client reads import.meta.url for __dirname. Point it at
  // the Fluid task file so CJS output does not see an empty import.meta.
  define: {
    'import.meta.url': JSON.stringify('file:///var/task/server.js'),
  },
  external: [
    '@prisma/adapter-pg',
    'prisma',
    'pg',
    '@aws-sdk/client-s3',
    '@aws-sdk/s3-request-presigner',
    '@sentry/node',
    'swagger-ui-express',
  ],
});

if (result.errors.length > 0) {
  process.exit(1);
}

// Vercel validates `entrypoint` before build; we keep `server.cjs` in git as a
// stub and overwrite it with the real CJS bundle for the Fluid packager.
const fs = await import('node:fs/promises');
await fs.copyFile(
  path.join(apiRoot, 'vercel-bundle.cjs'),
  path.join(apiRoot, 'server.cjs'),
);

console.log('Wrote vercel-bundle.cjs and replaced server.cjs');

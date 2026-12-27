import assert from 'node:assert/strict';
import test from 'node:test';
import {
  REQUIRED_ENV_KEYS,
  SECRET_ENV_KEYS,
  findTrackedEnvFiles,
  parseEnvFile,
  validateCspImplementation,
  validateEnvExample,
  validateGitignore,
  validateMigrations,
  validateNextConfig,
  validateObservability,
  validatePackageScripts,
  validateProxyHealthExclusion,
  validateRunbook,
  validateWorkerWorkflow,
} from './production-readiness-lib.mjs';

function makeEnvExample(overrides = {}) {
  const lines = [];
  for (const key of REQUIRED_ENV_KEYS) {
    lines.push(`${key}=${overrides[key] ?? (SECRET_ENV_KEYS.includes(key) ? '' : 'value')}`);
  }
  return lines.join('\n');
}

test('parseEnvFile reads simple, quoted and exported entries', () => {
  const entries = parseEnvFile(
    '# comment\nAI_PROVIDER=stub\nexport NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54321"\nKEY=\'x y\'\n',
  );
  assert.equal(entries.get('AI_PROVIDER'), 'stub');
  assert.equal(entries.get('NEXT_PUBLIC_SUPABASE_URL'), 'http://127.0.0.1:54321');
  assert.equal(entries.get('KEY'), 'x y');
});

test('validateEnvExample accepts documented empty secrets', () => {
  assert.deepEqual(validateEnvExample(makeEnvExample()), []);
  assert.deepEqual(
    validateEnvExample(`${makeEnvExample()}\nNEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY=\n`),
    ['ENV_EXAMPLE_PUBLIC_SECRET_NAME: NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY'],
  );
});

test('validateEnvExample rejects missing keys, filled secrets and public secret names', () => {
  const lines = makeEnvExample({ SUPABASE_SERVICE_ROLE_KEY: 'leaked-value' }).split('\n');
  const withoutDbUrl = lines.filter((line) => !line.startsWith('SUPABASE_DB_URL='));
  const problems = validateEnvExample(withoutDbUrl.join('\n'));
  assert.ok(problems.includes('ENV_EXAMPLE_MISSING_KEY: SUPABASE_DB_URL'));
  assert.ok(problems.includes('ENV_EXAMPLE_SECRET_HAS_VALUE: SUPABASE_SERVICE_ROLE_KEY'));
});

test('validateEnvExample rejects stub or empty production providers', () => {
  for (const key of [
    'AI_PROVIDER',
    'MEDIA_PROVIDER',
    'MARKET_RESEARCH_PROVIDER',
    'MEDIA_CATALOG_PROVIDER',
  ]) {
    const stubProblems = validateEnvExample(`${makeEnvExample()}\n${key}=stub`);
    assert.ok(stubProblems.includes(`ENV_EXAMPLE_PROVIDER_NOT_CONFIGURED: ${key}`));
    const emptyProblems = validateEnvExample(`${makeEnvExample()}\n${key}=`);
    assert.ok(emptyProblems.includes(`ENV_EXAMPLE_PROVIDER_NOT_CONFIGURED: ${key}`));
  }
});

test('validateMigrations enforces sortable 14-digit names and uniqueness', () => {
  assert.deepEqual(
    validateMigrations(['20261205000100_a.sql', '20261205000200_b.sql']),
    [],
  );
  const problems = validateMigrations([
    '20261205000200_b.sql',
    '20261205000100_a.sql',
    'bad.sql',
    'bad.sql',
  ]);
  assert.ok(problems.includes('MIGRATION_ORDER_UNSORTED'));
  assert.ok(problems.includes('MIGRATION_NAME_INVALID: bad.sql'));
  assert.ok(problems.includes('MIGRATION_DUPLICATE: bad.sql'));
  assert.deepEqual(validateMigrations([]), ['MIGRATIONS_EMPTY']);
});

test('findTrackedEnvFiles ignores examples and finds real env files', () => {
  assert.deepEqual(
    findTrackedEnvFiles([
      '.env.example',
      'apps/web/.env.local',
      '.env',
      'docs/env.md',
      'apps/mobile/.env.production',
    ]),
    ['apps/web/.env.local', '.env', 'apps/mobile/.env.production'],
  );
});

test('validateGitignore and validatePackageScripts require production helpers', () => {
  assert.deepEqual(validateGitignore('node_modules/\nbackups/\n'), []);
  assert.deepEqual(validateGitignore('node_modules/\n'), ['GITIGNORE_MISSING_BACKUPS']);

  assert.deepEqual(
    validatePackageScripts({
      'backup:db': 'node scripts/backup-db.mjs',
      'backup:db:local': 'node scripts/backup-db.mjs --local',
      'verify:backup': 'node scripts/verify-backup.mjs',
      'verify:production': 'node scripts/production-readiness.mjs',
      'cost:alarm': 'node scripts/cost-alarm.mjs',
    }),
    [],
  );
  assert.deepEqual(validatePackageScripts({}), [
    'PACKAGE_SCRIPT_MISSING: backup:db',
    'PACKAGE_SCRIPT_MISSING: backup:db:local',
    'PACKAGE_SCRIPT_MISSING: verify:backup',
    'PACKAGE_SCRIPT_MISSING: verify:production',
    'PACKAGE_SCRIPT_MISSING: cost:alarm',
  ]);
});

test('validateNextConfig and proxy check security headers and health exclusion', () => {
  const validConfig = [
    'poweredByHeader: false,',
    "'X-Content-Type-Options'",
    "'X-Frame-Options'",
    "'Referrer-Policy'",
    "'Permissions-Policy'",
    "'Strict-Transport-Security'",
    'withSentryConfig',
  ].join('\n');
  assert.deepEqual(validateNextConfig(validConfig), []);
  const problems = validateNextConfig('const config = {};');
  assert.equal(problems.length, 7);
  assert.deepEqual(validateProxyHealthExclusion('api/health'), []);
  assert.deepEqual(validateProxyHealthExclusion('other'), ['PROXY_MISSING_HEALTH_EXCLUSION']);
});

test('validateCspImplementation requires nonce policy directives and media sources', () => {
  const validProxy = "response.headers.set('Content-Security-Policy', buildContentSecurityPolicy())";
  const validCsp = [
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "'strict-dynamic'",
    'frame-src',
    'img-src',
    'media-src',
    'connect-src',
  ].join('\n');
  assert.deepEqual(validateCspImplementation(validProxy, validCsp), []);
  const problems = validateCspImplementation('', '');
  assert.equal(problems.length, 11);
});

test('validateRunbook and validateWorkerWorkflow require operational markers', () => {
  assert.deepEqual(
    validateRunbook(
      [
        'supabase db push',
        'Point-in-Time',
        'Vercel',
        'SUPABASE_DB_URL',
        'backup:db',
        'verify:production',
        'x-mindloom-worker-secret',
        'SENTRY_DSN',
        'cost-alarm.mjs',
        'AI_COST_ALERT_DAILY_USD',
        'Production AI alarm',
      ].join('\n'),
    ),
    [],
  );
  assert.equal(validateRunbook('empty').length, 11);

  assert.deepEqual(
    validateWorkerWorkflow(
      [
        'schedule:',
        'cron:',
        'workflow_dispatch:',
        'repository_dispatch:',
        'worker-tick',
        'Open a GitHub issue on failure',
        '/api/ai/worker',
        '/api/embed/worker',
        'x-mindloom-worker-secret',
        'scripts/reminder-push.mjs',
        'MINDLOOM_WEB_URL',
        'MINDLOOM_SUPABASE_PUBLISHABLE_KEY',
        'media-worker-once.ts',
        'NODE_OPTIONS: --conditions=react-server',
        'ffmpeg',
        'libreoffice-writer',
        'libreoffice-calc',
        'GOOGLE_AI_API_KEY',
        'Check AI cost and failure thresholds',
        'scripts/cost-alarm.mjs',
        '--github-alert',
        'AI_COST_ALERT_DAILY_USD',
      ].join('\n'),
    ),
    [],
  );
  assert.equal(validateWorkerWorkflow('empty').length, 22);
});

test('validateObservability requires scrubbing, Sentry transport and Next request hook', () => {
  const validObservability = [
    'reportServerError',
    'sanitizeObservabilityText',
    'sendSentryEvent',
    '[redacted-token]',
    '[redacted-email]',
  ].join('\n');
  const validInstrumentation =
    'export async function onRequestError() { Sentry.captureRequestError(); await reportServerError(); }';
  assert.deepEqual(validateObservability(validObservability, validInstrumentation), []);
  assert.equal(validateObservability('', '').length, 8);
});

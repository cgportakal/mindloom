#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  findTrackedEnvFiles,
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

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '..');

function readText(relativePath) {
  return readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

function runCheck(name, detail, problems) {
  if (problems.length === 0) {
    console.log(`[PASS] ${name}: ${detail}`);
    return true;
  }
  console.log(`[FAIL] ${name}: ${problems.join('; ')}`);
  return false;
}

const results = [];

results.push(
  runCheck(
    'env_example',
    '.env.example documents required keys with empty secrets',
    validateEnvExample(readText('.env.example')),
  ),
);

const gitFiles = spawnSync('git', ['ls-files'], { cwd: repoRoot, encoding: 'utf8' });
const trackedEnvFiles =
  gitFiles.status === 0 ? findTrackedEnvFiles(gitFiles.stdout.split(/\r?\n/).filter(Boolean)) : [];
results.push(
  runCheck(
    'tracked_env_files',
    'no real .env files are tracked',
    gitFiles.status === 0 ? trackedEnvFiles.map((file) => `TRACKED_ENV_FILE: ${file}`) : ['GIT_LS_FILES_FAILED'],
  ),
);

results.push(
  runCheck(
    'gitignore_backups',
    'backups/ is ignored',
    validateGitignore(readText('.gitignore')),
  ),
);

const migrationNames = readdirSync(path.join(repoRoot, 'supabase', 'migrations')).filter((name) =>
  name.endsWith('.sql'),
);
results.push(
  runCheck(
    'migrations',
    `${migrationNames.length} ordered 14-digit migration files`,
    validateMigrations(migrationNames),
  ),
);

const requiredFiles = [
  'docs/11-production-deploy-runbook.md',
  'apps/web/src/app/api/health/route.ts',
  'apps/web/src/lib/health.ts',
  'apps/web/src/lib/health.test.ts',
  'apps/web/next.config.ts',
  'apps/web/src/proxy.ts',
  'apps/web/src/lib/csp.ts',
  'apps/web/src/lib/observability.ts',
  'apps/web/src/instrumentation.ts',
  'apps/web/src/instrumentation-client.ts',
  'apps/web/src/lib/sentry-config.ts',
  'apps/web/src/lib/sentry-scrub.ts',
  'apps/web/src/sentry.server.config.ts',
  'apps/web/src/sentry.edge.config.ts',
  '.github/workflows/production-workers.yml',
  'scripts/backup-db.mjs',
  'scripts/verify-backup.mjs',
  'scripts/cost-alarm.mjs',
  'scripts/cost-alarm-lib.mjs',
];
const missingFiles = requiredFiles.filter((file) => !existsSync(path.join(repoRoot, file)));
results.push(
  runCheck(
    'production_assets',
    `${requiredFiles.length} deployment and backup assets present`,
    missingFiles.map((file) => `MISSING_ASSET: ${file}`),
  ),
);

results.push(
  runCheck(
    'next_security_headers',
    'security headers and poweredByHeader disabled',
    validateNextConfig(readText('apps/web/next.config.ts')),
  ),
);

results.push(
  runCheck(
    'health_proxy_exclusion',
    '/api/health bypasses session refresh proxy',
    validateProxyHealthExclusion(readText('apps/web/src/proxy.ts')),
  ),
);

results.push(
  runCheck(
    'csp_headers',
    'nonce-based CSP protects pages and allows media embeds',
    validateCspImplementation(
      readText('apps/web/src/proxy.ts'),
      readText('apps/web/src/lib/csp.ts'),
    ),
  ),
);

results.push(
  runCheck(
    'observability',
    'server errors are scrubbed and optionally sent to Sentry; request hook is wired',
    validateObservability(
      readText('apps/web/src/lib/observability.ts'),
      readText('apps/web/src/instrumentation.ts'),
    ),
  ),
);

results.push(
  runCheck(
    'worker_workflow',
    'scheduled production worker workflow calls AI/embedding queues, drains media with FFmpeg and LibreOffice, and sends reminders',
    validateWorkerWorkflow(readText('.github/workflows/production-workers.yml')),
  ),
);

results.push(
  runCheck(
    'runbook',
    'production deployment and backup runbook covers required steps',
    validateRunbook(readText('docs/11-production-deploy-runbook.md')),
  ),
);

const packageJson = JSON.parse(readText('package.json'));
results.push(
  runCheck(
    'package_scripts',
    'backup and readiness scripts are registered',
    validatePackageScripts(packageJson.scripts ?? {}),
  ),
);

const ciQuality = readText('.github/workflows/ci-quality.yml');
results.push(
  runCheck(
    'ci_readiness_gate',
    'CI quality workflow runs production readiness verification',
    ciQuality.includes('scripts/production-readiness.mjs')
      ? []
      : ['CI_MISSING_PRODUCTION_READINESS_STEP'],
  ),
);

const failed = results.filter((passed) => !passed).length;
console.log('');
console.log(
  `Production readiness: ${results.length - failed}/${results.length} checks passed. ` +
    'This verifies repository readiness only; cloud deployment steps are tracked in docs/11.',
);

process.exit(failed === 0 ? 0 : 1);

export const REQUIRED_ENV_KEYS = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_DB_URL',
  'AI_PROVIDER',
  'AI_WORKER_SECRET',
  'MARKET_RESEARCH_PROVIDER',
  'SENTRY_DSN',
  'SENTRY_ENVIRONMENT',
  'SENTRY_TRACES_SAMPLE_RATE',
  'SENTRY_AUTH_TOKEN',
  'AI_COST_ALERT_DAILY_USD',
  'AI_FAILURE_RATE_ALERT_PERCENT',
  'AI_ALARM_MIN_SAMPLES',
];

export const SECRET_ENV_KEYS = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_DB_URL',
  'AI_WORKER_SECRET',
  'VAULT_UNLOCK_SECRET',
  'OPENROUTER_API_KEY',
  'GOOGLE_AI_API_KEY',
  'OPENAI_API_KEY',
  'TAVILY_API_KEY',
  'GOOGLE_PLACES_API_KEY',
  'TMDB_API_KEY',
  'GOOGLE_BOOKS_API_KEY',
  'TELEGRAM_BOT_TOKEN',
  'CHANNEL_LINK_SECRET',
  'EXPO_ACCESS_TOKEN',
  'SENTRY_DSN',
  'SENTRY_AUTH_TOKEN',
];

const FORBIDDEN_PUBLIC_SECRET_NAMES = new Set(SECRET_ENV_KEYS);

const MIGRATION_FILE_PATTERN = /^\d{14}_[a-z0-9_]+\.sql$/;

/**
 * @param {string} text
 * @returns {Map<string, string>}
 */
export function parseEnvFile(text) {
  const entries = new Map();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const match = /^(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (!match) {
      continue;
    }
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    entries.set(match[1], value);
  }

  return entries;
}

/**
 * @param {string} text
 * @returns {string[]}
 */
export function validateEnvExample(text) {
  const entries = parseEnvFile(text);
  const problems = [];

  for (const key of REQUIRED_ENV_KEYS) {
    if (!entries.has(key)) {
      problems.push(`ENV_EXAMPLE_MISSING_KEY: ${key}`);
    }
  }

  for (const key of ['AI_PROVIDER', 'MARKET_RESEARCH_PROVIDER']) {
    if (!entries.has(key)) {
      continue;
    }
    const normalized = (entries.get(key) ?? '').trim().toLowerCase();
    if (normalized === '' || normalized === 'stub') {
      problems.push(`ENV_EXAMPLE_PROVIDER_NOT_CONFIGURED: ${key}`);
    }
  }

  for (const key of SECRET_ENV_KEYS) {
    const value = entries.get(key);
    if (value !== undefined && value !== '') {
      problems.push(`ENV_EXAMPLE_SECRET_HAS_VALUE: ${key}`);
    }
  }

  for (const key of [
    'AI_PROVIDER',
    'MEDIA_PROVIDER',
    'MARKET_RESEARCH_PROVIDER',
    'MEDIA_CATALOG_PROVIDER',
  ]) {
    if (!entries.has(key)) {
      continue;
    }
    const normalized = (entries.get(key) ?? '').trim().toLowerCase();
    if (normalized === '' || normalized === 'stub') {
      problems.push(`ENV_EXAMPLE_PROVIDER_NOT_CONFIGURED: ${key}`);
    }
  }

  for (const key of entries.keys()) {
    for (const prefix of ['NEXT_PUBLIC_', 'EXPO_PUBLIC_']) {
      if (!key.startsWith(prefix)) {
        continue;
      }
      const base = key.slice(prefix.length);
      if (FORBIDDEN_PUBLIC_SECRET_NAMES.has(base)) {
        problems.push(`ENV_EXAMPLE_PUBLIC_SECRET_NAME: ${key}`);
      }
    }
  }

  return problems;
}

/**
 * @param {string[]} names
 * @returns {string[]}
 */
export function validateMigrations(names) {
  const problems = [];
  const seen = new Set();

  if (names.length === 0) {
    return ['MIGRATIONS_EMPTY'];
  }

  for (const name of names) {
    if (!MIGRATION_FILE_PATTERN.test(name)) {
      problems.push(`MIGRATION_NAME_INVALID: ${name}`);
    }
    if (seen.has(name)) {
      problems.push(`MIGRATION_DUPLICATE: ${name}`);
    }
    seen.add(name);
  }

  const sorted = [...seen].sort();
  if (sorted.join('\n') !== [...seen].join('\n')) {
    problems.push('MIGRATION_ORDER_UNSORTED');
  }

  return problems;
}

/**
 * @param {string} text
 * @param {string[]} keywords
 * @returns {string[]}
 */
function requireKeywords(text, keywords, prefix) {
  return keywords
    .filter((keyword) => !text.includes(keyword))
    .map((keyword) => `${prefix}_MISSING: ${keyword}`);
}

/**
 * @param {string} text
 * @returns {string[]}
 */
export function validateRunbook(text) {
  return requireKeywords(
    text,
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
    ],
    'RUNBOOK',
  );
}

/**
 * @param {string} text
 * @returns {string[]}
 */
export function validateWorkerWorkflow(text) {
  return requireKeywords(
    text,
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
    ],
    'WORKER_WORKFLOW',
  );
}

/**
 * @param {string} text
 * @returns {string[]}
 */
export function validateNextConfig(text) {
  return requireKeywords(
    text,
    [
      'poweredByHeader: false',
      'X-Content-Type-Options',
      'X-Frame-Options',
      'Referrer-Policy',
      'Permissions-Policy',
      'Strict-Transport-Security',
      'withSentryConfig',
    ],
    'NEXT_CONFIG',
  );
}

/**
 * @param {string} text
 * @returns {string[]}
 */
export function validateProxyHealthExclusion(text) {
  return text.includes('api/health') ? [] : ['PROXY_MISSING_HEALTH_EXCLUSION'];
}

/**
 * @param {string} proxyText
 * @param {string} cspText
 * @returns {string[]}
 */
export function validateCspImplementation(proxyText, cspText) {
  const problems = [];
  if (!proxyText.includes('Content-Security-Policy')) {
    problems.push('CSP_MISSING_HEADER');
  }
  if (!proxyText.includes('buildContentSecurityPolicy')) {
    problems.push('CSP_MISSING_POLICY_BUILDER');
  }
  for (const marker of [
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "'strict-dynamic'",
    'frame-src',
    'img-src',
    'media-src',
    'connect-src',
  ]) {
    if (!cspText.includes(marker)) {
      problems.push(`CSP_MISSING_DIRECTIVE: ${marker}`);
    }
  }
  return problems;
}

/**
 * @param {string} observabilityText
 * @param {string} instrumentationText
 * @returns {string[]}
 */
export function validateObservability(observabilityText, instrumentationText) {
  const problems = requireKeywords(
    observabilityText,
    [
      'reportServerError',
      'sanitizeObservabilityText',
      'sendSentryEvent',
      '[redacted-token]',
      '[redacted-email]',
    ],
    'OBSERVABILITY',
  );
  if (!instrumentationText.includes('onRequestError')) {
    problems.push('OBSERVABILITY_MISSING_REQUEST_ERROR_HOOK');
  }
  if (!instrumentationText.includes('reportServerError')) {
    problems.push('OBSERVABILITY_MISSING_REPORT_CALL');
  }
  if (!instrumentationText.includes('Sentry.captureRequestError')) {
    problems.push('OBSERVABILITY_MISSING_SENTRY_REQUEST_CAPTURE');
  }
  return problems;
}

/**
 * @param {string[]} trackedFiles
 * @returns {string[]}
 */
export function findTrackedEnvFiles(trackedFiles) {
  return trackedFiles.filter((file) => {
    const base = file.split(/[\\/]/).pop() ?? '';
    if (!base.startsWith('.env')) {
      return false;
    }
    return !base.endsWith('.example');
  });
}

/**
 * @param {string} text
 * @returns {string[]}
 */
export function validateGitignore(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim());
  return lines.includes('backups/') ? [] : ['GITIGNORE_MISSING_BACKUPS'];
}

/**
 * @param {Record<string, string>} scripts
 * @returns {string[]}
 */
export function validatePackageScripts(scripts) {
  const required = [
    'backup:db',
    'backup:db:local',
    'verify:backup',
    'verify:production',
    'cost:alarm',
  ];
  return required
    .filter((name) => typeof scripts[name] !== 'string' || !scripts[name].trim())
    .map((name) => `PACKAGE_SCRIPT_MISSING: ${name}`);
}

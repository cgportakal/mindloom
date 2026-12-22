export const DEFAULT_ALERT_THRESHOLDS = {
  dailyCostUsd: 5,
  failureRatePercent: 25,
  minSamples: 10,
};

export const ALERT_ISSUE_TITLE = 'Production AI alarm';
export const SUPABASE_PAGE_SIZE = 1000;

function parseFinitePositive(raw, fallback) {
  if (typeof raw !== 'string' || !raw.trim()) {
    return fallback;
  }
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function parsePositiveInteger(raw, fallback) {
  if (typeof raw !== 'string' || !raw.trim()) {
    return fallback;
  }
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

export function parseCostAlarmArgs(argv = []) {
  let githubAlert = false;
  let help = false;
  let windowHours = 24;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg === '--github-alert') {
      githubAlert = true;
    } else if (arg === '--window-hours') {
      const value = argv[index + 1];
      if (value === undefined) {
        return { help, githubAlert, windowHours, error: 'MISSING_VALUE: --window-hours' };
      }
      const parsed = parsePositiveInteger(value, 0);
      if (parsed < 1 || parsed > 168) {
        return { help, githubAlert, windowHours, error: `INVALID_WINDOW_HOURS: ${value}` };
      }
      windowHours = parsed;
      index += 1;
    } else if (arg.startsWith('--window-hours=')) {
      const value = arg.slice('--window-hours='.length);
      const parsed = parsePositiveInteger(value, 0);
      if (parsed < 1 || parsed > 168) {
        return { help, githubAlert, windowHours, error: `INVALID_WINDOW_HOURS: ${value}` };
      }
      windowHours = parsed;
    } else {
      return { help, githubAlert, windowHours, error: `UNKNOWN_ARG: ${arg}` };
    }
  }

  return { help, githubAlert, windowHours, error: null };
}

export function resolveAlertThresholds(env = {}) {
  return {
    dailyCostUsd: parseFinitePositive(env.AI_COST_ALERT_DAILY_USD, DEFAULT_ALERT_THRESHOLDS.dailyCostUsd),
    failureRatePercent: parseFinitePositive(
      env.AI_FAILURE_RATE_ALERT_PERCENT,
      DEFAULT_ALERT_THRESHOLDS.failureRatePercent,
    ),
    minSamples: parsePositiveInteger(
      env.AI_ALARM_MIN_SAMPLES,
      DEFAULT_ALERT_THRESHOLDS.minSamples,
    ),
  };
}

export function buildCostQueryUrl({ supabaseUrl, sinceIso }) {
  const base = String(supabaseUrl ?? '').trim().replace(/\/+$/, '');
  if (!base) {
    throw new Error('SUPABASE_URL_MISSING');
  }
  return (
    `${base}/rest/v1/ai_analyses` +
    `?select=status,estimated_cost_usd&created_at=gte.${encodeURIComponent(sinceIso)}` +
    `&order=created_at.asc`
  );
}

function normalizeRow(row) {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) {
    throw new Error('COST_QUERY_INVALID_ROW');
  }
  const status = typeof row.status === 'string' ? row.status : 'unknown';
  const rawCost = row.estimated_cost_usd;
  const numericCost =
    typeof rawCost === 'number'
      ? rawCost
      : typeof rawCost === 'string' && rawCost.trim()
        ? Number(rawCost)
        : 0;
  return {
    status,
    estimatedCostUsd: Number.isFinite(numericCost) && numericCost > 0 ? numericCost : 0,
  };
}

export async function fetchAiRows({
  supabaseUrl,
  serviceKey,
  sinceIso,
  fetchImpl = fetch,
  pageSize = SUPABASE_PAGE_SIZE,
  timeoutMs = 15000,
}) {
  if (!String(supabaseUrl ?? '').trim()) {
    throw new Error('SUPABASE_URL_MISSING');
  }
  if (!String(serviceKey ?? '').trim()) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY_MISSING');
  }
  const baseUrl = buildCostQueryUrl({ supabaseUrl, sinceIso });
  const size = Math.max(1, Math.min(Math.trunc(pageSize), SUPABASE_PAGE_SIZE));
  const rows = [];
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    Accept: 'application/json',
  };

  for (let offset = 0; offset < 100000; offset += size) {
    const response = await fetchImpl(baseUrl, {
      method: 'GET',
      headers: { ...headers, Range: `${offset}-${offset + size - 1}` },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 416) {
      break;
    }
    if (!response.ok) {
      throw new Error(`COST_QUERY_FAILED: ${response.status}`);
    }
    const payload = await response.json();
    if (!Array.isArray(payload)) {
      throw new Error('COST_QUERY_INVALID_RESPONSE');
    }
    for (const row of payload) {
      rows.push(normalizeRow(row));
    }
    if (payload.length < size) {
      break;
    }
  }

  return rows;
}

export function summarizeAiUsage(rows = []) {
  const normalized = rows.map(normalizeRow);
  let completed = 0;
  let failed = 0;
  let inFlight = 0;
  let totalCostUsd = 0;

  for (const row of normalized) {
    if (row.status === 'completed') {
      completed += 1;
    } else if (row.status === 'failed') {
      failed += 1;
    } else {
      inFlight += 1;
    }
    totalCostUsd += row.estimatedCostUsd;
  }

  const terminalCalls = completed + failed;
  const failureRatePercent =
    terminalCalls > 0 ? Math.round((failed / terminalCalls) * 10000) / 100 : 0;

  return {
    totalCalls: normalized.length,
    completed,
    failed,
    inFlight,
    terminalCalls,
    failureRatePercent,
    totalCostUsd: Math.round(totalCostUsd * 1_000_000) / 1_000_000,
  };
}

export function evaluateAlerts(summary, thresholds) {
  const alerts = [];
  if (summary.totalCostUsd >= thresholds.dailyCostUsd) {
    alerts.push({
      code: 'AI_COST_THRESHOLD',
      value: summary.totalCostUsd,
      threshold: thresholds.dailyCostUsd,
      message: `Estimated AI cost (${summary.totalCostUsd.toFixed(6)} USD) reached the ${thresholds.dailyCostUsd} USD threshold.`,
    });
  }
  if (
    summary.terminalCalls >= thresholds.minSamples &&
    summary.failureRatePercent >= thresholds.failureRatePercent
  ) {
    alerts.push({
      code: 'AI_FAILURE_RATE_THRESHOLD',
      value: summary.failureRatePercent,
      threshold: thresholds.failureRatePercent,
      message: `AI failure rate (${summary.failureRatePercent}%) reached the ${thresholds.failureRatePercent}% threshold across ${summary.terminalCalls} terminal calls.`,
    });
  }
  return { alerted: alerts.length > 0, alerts };
}

export function buildAlertIssueBody({
  summary,
  thresholds,
  windowHours,
  nowIso,
  runUrl,
}) {
  const lines = [
    `Production AI alarm threshold was exceeded at ${nowIso}.`,
    '',
    `Window: last ${windowHours} hours`,
    `Total calls: ${summary.totalCalls}`,
    `Completed: ${summary.completed}`,
    `Failed: ${summary.failed}`,
    `In flight (queued/running): ${summary.inFlight}`,
    `Failure rate: ${summary.failureRatePercent}% (threshold ${thresholds.failureRatePercent}%, min samples ${thresholds.minSamples})`,
    `Estimated cost: ${summary.totalCostUsd.toFixed(6)} USD (threshold ${thresholds.dailyCostUsd} USD)`,
    '',
    'Thresholds are configured by AI_COST_ALERT_DAILY_USD, AI_FAILURE_RATE_ALERT_PERCENT and AI_ALARM_MIN_SAMPLES.',
    'Inspect `public.ai_analyses` and the Production workers run before changing thresholds.',
  ];
  if (runUrl) {
    lines.push('', `Workflow run: ${runUrl}`);
  }
  return lines.join('\n');
}

export async function postGitHubAlert({
  repository,
  token,
  summary,
  thresholds,
  alerts,
  windowHours,
  nowIso,
  runUrl,
  fetchImpl = fetch,
  timeoutMs = 10000,
}) {
  if (!alerts.some((alert) => alert && typeof alert.code === 'string')) {
    return { action: 'none' };
  }
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(String(repository ?? ''))) {
    throw new Error('GITHUB_REPOSITORY_INVALID');
  }
  if (!String(token ?? '').trim()) {
    throw new Error('GITHUB_TOKEN_MISSING');
  }

  const headers = {
    accept: 'application/vnd.github+json',
    authorization: `Bearer ${token}`,
    'x-github-api-version': '2022-11-28',
  };
  const searchQuery = `repo:${repository} is:issue is:open in:title "${ALERT_ISSUE_TITLE}"`;
  const searchResponse = await fetchImpl(
    `https://api.github.com/search/issues?q=${encodeURIComponent(searchQuery)}&per_page=20`,
    { headers, signal: AbortSignal.timeout(timeoutMs) },
  );
  if (!searchResponse.ok) {
    throw new Error(`GITHUB_ALERT_SEARCH_FAILED: ${searchResponse.status}`);
  }
  const searchPayload = await searchResponse.json();
  const items = Array.isArray(searchPayload?.items) ? searchPayload.items : [];
  const existing = items.find(
    (item) => item && item.title === ALERT_ISSUE_TITLE && item.state === 'open' && item.pull_request === undefined,
  );
  if (existing) {
    return {
      action: 'existing',
      number: typeof existing.number === 'number' ? existing.number : null,
    };
  }

  const createResponse = await fetchImpl(`https://api.github.com/repos/${repository}/issues`, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({
      title: ALERT_ISSUE_TITLE,
      body: buildAlertIssueBody({ summary, thresholds, windowHours, nowIso, runUrl }),
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!createResponse.ok) {
    throw new Error(`GITHUB_ALERT_CREATE_FAILED: ${createResponse.status}`);
  }
  const created = await createResponse.json();
  return {
    action: 'created',
    number: typeof created?.number === 'number' ? created.number : null,
    url: typeof created?.html_url === 'string' ? created.html_url : null,
  };
}

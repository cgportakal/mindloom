import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALERT_ISSUE_TITLE,
  DEFAULT_ALERT_THRESHOLDS,
  buildAlertIssueBody,
  buildCostQueryUrl,
  evaluateAlerts,
  fetchAiRows,
  parseCostAlarmArgs,
  postGitHubAlert,
  resolveAlertThresholds,
  summarizeAiUsage,
} from './cost-alarm-lib.mjs';

test('parseCostAlarmArgs parses help, alert flag and window', () => {
  assert.deepEqual(parseCostAlarmArgs(['--help']), {
    help: true,
    githubAlert: false,
    windowHours: 24,
    error: null,
  });
  assert.deepEqual(parseCostAlarmArgs(['--github-alert', '--window-hours=6']), {
    help: false,
    githubAlert: true,
    windowHours: 6,
    error: null,
  });
  assert.equal(parseCostAlarmArgs(['--nope']).error, 'UNKNOWN_ARG: --nope');
  assert.match(parseCostAlarmArgs(['--window-hours=0']).error, /INVALID_WINDOW_HOURS/);
  assert.match(parseCostAlarmArgs(['--window-hours']).error, /MISSING_VALUE/);
});

test('resolveAlertThresholds applies positive defaults and rejects invalid values', () => {
  assert.deepEqual(resolveAlertThresholds({}), DEFAULT_ALERT_THRESHOLDS);
  assert.deepEqual(
    resolveAlertThresholds({
      AI_COST_ALERT_DAILY_USD: '12.5',
      AI_FAILURE_RATE_ALERT_PERCENT: '10',
      AI_ALARM_MIN_SAMPLES: '5',
    }),
    { dailyCostUsd: 12.5, failureRatePercent: 10, minSamples: 5 },
  );
  assert.deepEqual(
    resolveAlertThresholds({
      AI_COST_ALERT_DAILY_USD: '0',
      AI_FAILURE_RATE_ALERT_PERCENT: 'abc',
      AI_ALARM_MIN_SAMPLES: '1.5',
    }),
    DEFAULT_ALERT_THRESHOLDS,
  );
});

test('buildCostQueryUrl encodes the 24h window and selects only safe columns', () => {
  const url = buildCostQueryUrl({
    supabaseUrl: 'https://project.supabase.co/',
    sinceIso: '2026-12-21T12:00:00.000Z',
  });
  assert.equal(
    url,
    'https://project.supabase.co/rest/v1/ai_analyses?select=status,estimated_cost_usd&created_at=gte.2026-12-21T12%3A00%3A00.000Z&order=created_at.asc',
  );
  assert.throws(() => buildCostQueryUrl({ supabaseUrl: '', sinceIso: 'x' }), /SUPABASE_URL_MISSING/);
});

test('fetchAiRows reads pages with Range headers and service-role auth', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    if (calls.length === 1) {
      return new Response(
        JSON.stringify([
          { status: 'completed', estimated_cost_usd: '0.001250' },
          { status: 'failed', estimated_cost_usd: 0 },
        ]),
        { status: 200 },
      );
    }
    return new Response('[]', { status: 200 });
  };

  const rows = await fetchAiRows({
    supabaseUrl: 'https://project.supabase.co',
    serviceKey: 'service-key',
    sinceIso: '2026-12-21T12:00:00.000Z',
    fetchImpl,
    pageSize: 2,
  });

  assert.deepEqual(rows, [
    { status: 'completed', estimatedCostUsd: 0.00125 },
    { status: 'failed', estimatedCostUsd: 0 },
  ]);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].init.headers.apikey, 'service-key');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer service-key');
  assert.equal(calls[0].init.headers.Range, '0-1');
  assert.equal(calls[1].init.headers.Range, '2-3');
});

test('fetchAiRows rejects missing credentials and invalid payloads', async () => {
  await assert.rejects(
    fetchAiRows({ supabaseUrl: '', serviceKey: 'k', sinceIso: '2026-01-01T00:00:00Z' }),
    /SUPABASE_URL_MISSING/,
  );
  await assert.rejects(
    fetchAiRows({ supabaseUrl: 'https://x.supabase.co', serviceKey: '', sinceIso: 'x' }),
    /SUPABASE_SERVICE_ROLE_KEY_MISSING/,
  );
  await assert.rejects(
    fetchAiRows({
      supabaseUrl: 'https://x.supabase.co',
      serviceKey: 'k',
      sinceIso: 'x',
      fetchImpl: async () => new Response(JSON.stringify({ error: 'nope' }), { status: 200 }),
    }),
    /COST_QUERY_INVALID_RESPONSE/,
  );
});

test('summarizeAiUsage computes terminal failure rate, cost and in-flight calls', () => {
  const summary = summarizeAiUsage([
    { status: 'completed', estimated_cost_usd: 0.001 },
    { status: 'completed', estimated_cost_usd: 0.002 },
    { status: 'failed', estimated_cost_usd: 0 },
    { status: 'queued', estimated_cost_usd: 0 },
    { status: 'running', estimated_cost_usd: 0 },
  ]);
  assert.deepEqual(summary, {
    totalCalls: 5,
    completed: 2,
    failed: 1,
    inFlight: 2,
    terminalCalls: 3,
    failureRatePercent: 33.33,
    totalCostUsd: 0.003,
  });
});

test('evaluateAlerts enforces cost threshold and min samples for failure rate', () => {
  const thresholds = { dailyCostUsd: 1, failureRatePercent: 25, minSamples: 3 };
  const costOnly = evaluateAlerts(
    { totalCalls: 1, completed: 1, failed: 0, inFlight: 0, terminalCalls: 1, failureRatePercent: 0, totalCostUsd: 1 },
    thresholds,
  );
  assert.equal(costOnly.alerted, true);
  assert.deepEqual(costOnly.alerts.map((alert) => alert.code), ['AI_COST_THRESHOLD']);

  const tooFew = evaluateAlerts(
    { totalCalls: 2, completed: 1, failed: 1, inFlight: 0, terminalCalls: 2, failureRatePercent: 50, totalCostUsd: 0.1 },
    thresholds,
  );
  assert.equal(tooFew.alerted, false);

  const both = evaluateAlerts(
    { totalCalls: 4, completed: 1, failed: 3, inFlight: 0, terminalCalls: 4, failureRatePercent: 75, totalCostUsd: 2 },
    thresholds,
  );
  assert.deepEqual(both.alerts.map((alert) => alert.code), [
    'AI_COST_THRESHOLD',
    'AI_FAILURE_RATE_THRESHOLD',
  ]);
});

test('buildAlertIssueBody includes metrics, thresholds and run link', () => {
  const body = buildAlertIssueBody({
    summary: {
      totalCalls: 4,
      completed: 1,
      failed: 3,
      inFlight: 0,
      terminalCalls: 4,
      failureRatePercent: 75,
      totalCostUsd: 2,
    },
    thresholds: { dailyCostUsd: 1, failureRatePercent: 25, minSamples: 3 },
    windowHours: 24,
    nowIso: '2026-12-22T12:00:00.000Z',
    runUrl: 'https://github.com/cgportakal/mindloom/actions/runs/1',
  });
  assert.match(body, /last 24 hours/);
  assert.match(body, /Estimated cost: 2\.000000 USD/);
  assert.match(body, /Failure rate: 75%/);
  assert.match(body, /actions\/runs\/1/);
});

test('postGitHubAlert searches first, deduplicates open alert issues and creates when missing', async () => {
  const requests = [];
  const fetchImpl = async (url, init) => {
    requests.push({ url, init });
    if (String(url).includes('/search/issues')) {
      return new Response(JSON.stringify({ items: [] }), { status: 200 });
    }
    return new Response(
      JSON.stringify({ number: 42, html_url: 'https://github.com/o/r/issues/42' }),
      { status: 201 },
    );
  };
  const args = {
    repository: 'o/r',
    token: 'token',
    summary: {
      totalCalls: 1,
      completed: 1,
      failed: 0,
      inFlight: 0,
      terminalCalls: 1,
      failureRatePercent: 0,
      totalCostUsd: 10,
    },
    thresholds: DEFAULT_ALERT_THRESHOLDS,
    alerts: [{ code: 'AI_COST_THRESHOLD' }],
    windowHours: 24,
    nowIso: '2026-12-22T12:00:00.000Z',
    fetchImpl,
  };

  const created = await postGitHubAlert(args);
  assert.deepEqual(created, {
    action: 'created',
    number: 42,
    url: 'https://github.com/o/r/issues/42',
  });
  assert.equal(requests.length, 2);
  assert.ok(requests[0].url.includes(encodeURIComponent('repo:o/r')));
  const createdBody = JSON.parse(requests[1].init.body);
  assert.equal(createdBody.title, ALERT_ISSUE_TITLE);
  assert.match(createdBody.body, /Production AI alarm/);

  const existingFetch = async (url) => {
    assert.ok(String(url).includes('/search/issues'));
    return new Response(
      JSON.stringify({ items: [{ title: ALERT_ISSUE_TITLE, state: 'open', number: 7 }] }),
      { status: 200 },
    );
  };
  const existing = await postGitHubAlert({ ...args, fetchImpl: existingFetch });
  assert.deepEqual(existing, { action: 'existing', number: 7 });
});

test('postGitHubAlert skips GitHub entirely when there are no alerts', async () => {
  let called = false;
  const result = await postGitHubAlert({
    repository: 'o/r',
    token: 'token',
    alerts: [],
    fetchImpl: async () => {
      called = true;
      return new Response('{}');
    },
  });
  assert.deepEqual(result, { action: 'none' });
  assert.equal(called, false);
});

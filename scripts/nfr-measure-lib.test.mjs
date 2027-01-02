import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NFR_THRESHOLDS,
  buildHybridSearchRpcUrl,
  buildNfrReport,
  buildTextSearchQueryUrl,
  buildTier1CostQueryUrl,
  buildVectorSearchRpcUrl,
  evaluateLatencyStatus,
  parseCaptureMetricsFile,
  parseNfrMeasureArgs,
  percentile,
  summarizeLatencies,
  summarizeTier1Cost,
} from './nfr-measure-lib.mjs';

test('parseNfrMeasureArgs parses defaults and flags', () => {
  assert.deepEqual(parseNfrMeasureArgs([]), {
    help: false,
    mode: 'all',
    samples: 30,
    warmup: 5,
    query: 'mindloom',
    workspaceId: null,
    captureFile: null,
    error: null,
  });

  const parsed = parseNfrMeasureArgs([
    '--mode=search',
    '--samples=12',
    '--warmup=0',
    '--query=kahve',
    '--workspace-id=ws-1',
    '--capture-file=cap.json',
  ]);
  assert.equal(parsed.mode, 'search');
  assert.equal(parsed.samples, 12);
  assert.equal(parsed.warmup, 0);
  assert.equal(parsed.query, 'kahve');
  assert.equal(parsed.workspaceId, 'ws-1');
  assert.equal(parsed.captureFile, 'cap.json');

  assert.match(parseNfrMeasureArgs(['--mode=bad']).error, /INVALID_MODE/);
  assert.match(parseNfrMeasureArgs(['--samples=0']).error, /INVALID_SAMPLES/);
  assert.match(parseNfrMeasureArgs(['--warmup=99']).error, /INVALID_WARMUP/);
  assert.match(parseNfrMeasureArgs(['--unknown']).error, /UNKNOWN_ARG/);
});

test('percentile and summarizeLatencies compute nearest-rank stats', () => {
  const values = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  assert.equal(percentile(values, 50), 50);
  assert.equal(percentile(values, 95), 100);
  assert.equal(percentile([], 95), null);

  const summary = summarizeLatencies(values);
  assert.equal(summary.count, 10);
  assert.equal(summary.min, 10);
  assert.equal(summary.p50, 50);
  assert.equal(summary.p95, 100);
  assert.equal(summary.max, 100);
  assert.equal(summary.mean, 55);
  assert.deepEqual(summarizeLatencies([]), {
    count: 0,
    min: null,
    p50: null,
    p95: null,
    max: null,
    mean: null,
  });
});

test('evaluateLatencyStatus enforces NFR thresholds', () => {
  assert.equal(NFR_THRESHOLDS.hybridSearchP95Ms, 250);
  assert.equal(evaluateLatencyStatus(249.99, 250), 'PASSED');
  assert.equal(evaluateLatencyStatus(250, 250), 'FAILED');
  assert.equal(evaluateLatencyStatus(null, 250), 'NOT_RUN');
});

test('build query URLs encode REST filters safely', () => {
  assert.equal(
    buildTier1CostQueryUrl({ supabaseUrl: 'http://127.0.0.1:55321/', limit: 50 }),
    'http://127.0.0.1:55321/rest/v1/ai_analyses?select=analysis_type,status,provider_model,estimated_cost_usd,completed_at&analysis_type=eq.tier1_enrichment&status=eq.completed&order=completed_at.desc&limit=50',
  );
  assert.equal(
    buildTextSearchQueryUrl({ supabaseUrl: 'http://127.0.0.1:55321', query: 'kahve dükkanı', limit: 5 }),
    'http://127.0.0.1:55321/rest/v1/mind_nodes?select=id,title&search_vector=wfts(simple).kahve%20d%C3%BCkkan%C4%B1&limit=5',
  );
  assert.equal(
    buildVectorSearchRpcUrl({ supabaseUrl: 'http://127.0.0.1:55321' }),
    'http://127.0.0.1:55321/rest/v1/rpc/match_related_nodes',
  );
  assert.equal(
    buildHybridSearchRpcUrl({ supabaseUrl: 'http://127.0.0.1:55321' }),
    'http://127.0.0.1:55321/rest/v1/rpc/hybrid_search_nodes',
  );
  assert.throws(() => buildTier1CostQueryUrl({ supabaseUrl: '' }), /SUPABASE_URL_MISSING/);
});

test('summarizeTier1Cost averages completed tier1 rows and checks threshold', () => {
  const passed = summarizeTier1Cost([
    { analysis_type: 'tier1_enrichment', status: 'completed', estimated_cost_usd: 0.0001 },
    { analysis_type: 'tier1_enrichment', status: 'completed', estimated_cost_usd: '0.0003' },
    { analysis_type: 'tier1_enrichment', status: 'failed', estimated_cost_usd: 5 },
    { analysis_type: 'document_synthesis', status: 'completed', estimated_cost_usd: 5 },
  ]);
  assert.equal(passed.samples, 2);
  assert.equal(passed.averageCostUsd, 0.0002);
  assert.equal(passed.maxCostUsd, 0.0003);
  assert.equal(passed.status, 'PASSED');

  const failed = summarizeTier1Cost([
    { analysis_type: 'tier1_enrichment', status: 'completed', estimated_cost_usd: 0.01 },
  ]);
  assert.equal(failed.status, 'FAILED');

  assert.equal(summarizeTier1Cost([]).status, 'NOT_RUN');
});

test('parseCaptureMetricsFile evaluates open/save P95 thresholds', () => {
  const passed = parseCaptureMetricsFile({
    captureOpenMs: [100, 200, 300, 400],
    captureSaveMs: [10, 20, 30, 40],
  });
  assert.equal(passed.status, 'PASSED');
  assert.equal(passed.captureOpen.p95, 400);
  assert.equal(passed.captureSave.p95, 40);

  const failed = parseCaptureMetricsFile({
    captureOpenMs: [600],
    captureSaveMs: [20],
  });
  assert.equal(failed.status, 'FAILED');
  assert.equal(failed.captureOpen.status, 'FAILED');

  assert.equal(parseCaptureMetricsFile(null).status, 'NOT_RUN');
  assert.equal(parseCaptureMetricsFile({ captureOpenMs: [] }).status, 'NOT_RUN');
});

test('buildNfrReport passes hybrid search when P95 is below threshold', () => {
  const report = buildNfrReport({
    hybridSearch: { durations: [40, 60, 80] },
    textSearch: { durations: [10, 20, 30] },
    vectorSearch: { durations: [15, 25, 35] },
    tier1Cost: summarizeTier1Cost([
      { analysis_type: 'tier1_enrichment', status: 'completed', estimated_cost_usd: 0.0001 },
    ]),
    capture: { status: 'NOT_RUN', reason: 'NO_CAPTURE_METRICS' },
  });

  assert.equal(report.nfrPerf02HybridSearch.status, 'PASSED');
  assert.equal(report.nfrPerf02HybridSearch.p95Ms, 80);
  assert.equal(report.nfrPerf02HybridSearch.hybridSearch.p95, 80);
  assert.equal(report.nfrPerf02HybridSearch.textSearch.p95, 30);
  assert.equal(report.nfrPerf02HybridSearch.vectorSearch.p95, 35);
  assert.equal(report.nfrCost01Tier1.status, 'PASSED');
  assert.equal(report.nfrPerf01Capture.status, 'NOT_RUN');
});

test('buildNfrReport marks hybrid search failed above threshold and not_run without samples', () => {
  const failed = buildNfrReport({ hybridSearch: { durations: [300, 260, 255] } });
  assert.equal(failed.nfrPerf02HybridSearch.status, 'FAILED');
  assert.equal(failed.nfrPerf02HybridSearch.reason, 'HYBRID_SEARCH_P95_EXCEEDED');
  assert.equal(failed.nfrPerf02HybridSearch.p95Ms, 300);

  const notRun = buildNfrReport({});
  assert.equal(notRun.nfrPerf02HybridSearch.status, 'NOT_RUN');
  assert.equal(notRun.nfrPerf02HybridSearch.reason, 'HYBRID_SEARCH_NOT_MEASURED');
  assert.equal(notRun.nfrPerf02HybridSearch.p95Ms, null);
});

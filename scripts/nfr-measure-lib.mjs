export const NFR_THRESHOLDS = Object.freeze({
  captureOpenMs: 500,
  captureSaveMs: 150,
  hybridSearchP95Ms: 250,
  tier1CostPerNoteUsd: 0.002,
  assistantQueueWriteP95Ms: 300,
});

export const NFR_DEFAULTS = Object.freeze({
  mode: 'all',
  samples: 30,
  warmup: 5,
  query: 'mindloom',
  limit: 20,
});

function parsePositiveInteger(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    return null;
  }
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : null;
}

export function parseNfrMeasureArgs(argv = []) {
  const options = {
    help: false,
    mode: NFR_DEFAULTS.mode,
    samples: NFR_DEFAULTS.samples,
    warmup: NFR_DEFAULTS.warmup,
    query: NFR_DEFAULTS.query,
    workspaceId: null,
    captureFile: null,
    error: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg.startsWith('--mode=')) {
      const value = arg.slice('--mode='.length);
      if (!['all', 'search', 'cost'].includes(value)) {
        return { ...options, error: `INVALID_MODE: ${value}` };
      }
      options.mode = value;
    } else if (arg.startsWith('--samples=')) {
      const value = parsePositiveInteger(arg.slice('--samples='.length));
      if (value === null || value > 200) {
        return { ...options, error: `INVALID_SAMPLES: ${arg.slice('--samples='.length)}` };
      }
      options.samples = value;
    } else if (arg.startsWith('--warmup=')) {
      const value = Number(arg.slice('--warmup='.length));
      if (!Number.isInteger(value) || value < 0 || value > 50) {
        return { ...options, error: `INVALID_WARMUP: ${arg.slice('--warmup='.length)}` };
      }
      options.warmup = value;
    } else if (arg.startsWith('--query=')) {
      const value = arg.slice('--query='.length).trim();
      if (!value) {
        return { ...options, error: 'INVALID_QUERY' };
      }
      options.query = value;
    } else if (arg.startsWith('--workspace-id=')) {
      options.workspaceId = arg.slice('--workspace-id='.length).trim() || null;
    } else if (arg.startsWith('--capture-file=')) {
      options.captureFile = arg.slice('--capture-file='.length).trim() || null;
    } else {
      return { ...options, error: `UNKNOWN_ARG: ${arg}` };
    }
  }

  return options;
}

export function percentile(values, percentileValue) {
  if (!Array.isArray(values) || values.length === 0) {
    return null;
  }
  if (!Number.isFinite(percentileValue) || percentileValue <= 0 || percentileValue > 100) {
    throw new Error('INVALID_PERCENTILE');
  }
  const sorted = values
    .filter((value) => typeof value === 'number' && Number.isFinite(value))
    .sort((a, b) => a - b);
  if (sorted.length === 0) {
    return null;
  }
  const rank = Math.ceil((percentileValue / 100) * sorted.length);
  return sorted[Math.min(sorted.length - 1, Math.max(0, rank - 1))];
}

export function summarizeLatencies(values = []) {
  const samples = values.filter((value) => typeof value === 'number' && Number.isFinite(value));
  if (samples.length === 0) {
    return { count: 0, min: null, p50: null, p95: null, max: null, mean: null };
  }
  const sorted = [...samples].sort((a, b) => a - b);
  const total = samples.reduce((sum, value) => sum + value, 0);
  const round = (value) => Math.round(value * 100) / 100;
  return {
    count: samples.length,
    min: round(sorted[0]),
    p50: round(percentile(sorted, 50)),
    p95: round(percentile(sorted, 95)),
    max: round(sorted[sorted.length - 1]),
    mean: round(total / samples.length),
  };
}

export function evaluateLatencyStatus(p95, thresholdMs) {
  if (typeof p95 !== 'number' || !Number.isFinite(p95)) {
    return 'NOT_RUN';
  }
  return p95 < thresholdMs ? 'PASSED' : 'FAILED';
}

export function buildTier1CostQueryUrl({ supabaseUrl, limit = 500 }) {
  const base = String(supabaseUrl ?? '').trim().replace(/\/+$/, '');
  if (!base) {
    throw new Error('SUPABASE_URL_MISSING');
  }
  const safeLimit = Math.max(1, Math.min(Math.trunc(Number(limit) || 500), 1000));
  return (
    `${base}/rest/v1/ai_analyses` +
    '?select=analysis_type,status,provider_model,estimated_cost_usd,completed_at' +
    '&analysis_type=eq.tier1_enrichment&status=eq.completed' +
    `&order=completed_at.desc&limit=${safeLimit}`
  );
}

export function buildTextSearchQueryUrl({ supabaseUrl, query, limit = 20 }) {
  const base = String(supabaseUrl ?? '').trim().replace(/\/+$/, '');
  if (!base) {
    throw new Error('SUPABASE_URL_MISSING');
  }
  const safeLimit = Math.max(1, Math.min(Math.trunc(Number(limit) || 20), 100));
  return (
    `${base}/rest/v1/mind_nodes` +
    `?select=id,title&search_vector=wfts(simple).${encodeURIComponent(query)}&limit=${safeLimit}`
  );
}

export function buildVectorSearchRpcUrl({ supabaseUrl }) {
  const base = String(supabaseUrl ?? '').trim().replace(/\/+$/, '');
  if (!base) {
    throw new Error('SUPABASE_URL_MISSING');
  }
  return `${base}/rest/v1/rpc/match_related_nodes`;
}

export function buildHybridSearchRpcUrl({ supabaseUrl }) {
  const base = String(supabaseUrl ?? '').trim().replace(/\/+$/, '');
  if (!base) {
    throw new Error('SUPABASE_URL_MISSING');
  }
  return `${base}/rest/v1/rpc/hybrid_search_nodes`;
}

export function buildFirstWorkspaceQueryUrl({ supabaseUrl }) {
  const base = String(supabaseUrl ?? '').trim().replace(/\/+$/, '');
  if (!base) {
    throw new Error('SUPABASE_URL_MISSING');
  }
  return `${base}/rest/v1/workspaces?select=id&order=created_at.asc&limit=1`;
}

export async function fetchTier1CostRows({
  supabaseUrl,
  serviceKey,
  limit = 500,
  fetchImpl = fetch,
  timeoutMs = 15000,
}) {
  if (!String(serviceKey ?? '').trim()) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY_MISSING');
  }
  const response = await fetchImpl(buildTier1CostQueryUrl({ supabaseUrl, limit }), {
    method: 'GET',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`TIER1_QUERY_FAILED: ${response.status}`);
  }
  const payload = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error('TIER1_QUERY_INVALID_RESPONSE');
  }
  return payload;
}

export function summarizeTier1Cost(rows = []) {
  const costs = rows
    .filter((row) => row && row.analysis_type === 'tier1_enrichment' && row.status === 'completed')
    .map((row) => row.estimated_cost_usd)
    .map((raw) => (typeof raw === 'number' ? raw : Number(raw)))
    .filter((value) => Number.isFinite(value) && value >= 0);

  if (costs.length === 0) {
    return {
      samples: 0,
      averageCostUsd: null,
      maxCostUsd: null,
      thresholdUsd: NFR_THRESHOLDS.tier1CostPerNoteUsd,
      status: 'NOT_RUN',
    };
  }

  const total = costs.reduce((sum, value) => sum + value, 0);
  const average = total / costs.length;
  const round = (value) => Math.round(value * 1_000_000_000) / 1_000_000_000;
  return {
    samples: costs.length,
    averageCostUsd: round(average),
    maxCostUsd: round(Math.max(...costs)),
    thresholdUsd: NFR_THRESHOLDS.tier1CostPerNoteUsd,
    status: average < NFR_THRESHOLDS.tier1CostPerNoteUsd ? 'PASSED' : 'FAILED',
  };
}

export function measureHttpRequest({
  url,
  init = {},
  warmup = 5,
  samples = 30,
  fetchImpl = fetch,
  timeoutMs = 15000,
}) {
  const measureOne = async () => {
    const startedAt = performance.now();
    const response = await fetchImpl(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    });
    await response.arrayBuffer();
    const durationMs = performance.now() - startedAt;
    if (!response.ok) {
      throw new Error(`BENCHMARK_HTTP_FAILED: ${response.status}`);
    }
    return Math.round(durationMs * 100) / 100;
  };

  return (async () => {
    for (let index = 0; index < warmup; index += 1) {
      await measureOne();
    }
    const durations = [];
    for (let index = 0; index < samples; index += 1) {
      durations.push(await measureOne());
    }
    return durations;
  })();
}

export function parseCaptureMetricsFile(data) {
  const openSamples = Array.isArray(data?.captureOpenMs)
    ? data.captureOpenMs.filter((value) => typeof value === 'number' && Number.isFinite(value))
    : [];
  const saveSamples = Array.isArray(data?.captureSaveMs)
    ? data.captureSaveMs.filter((value) => typeof value === 'number' && Number.isFinite(value))
    : [];
  if (openSamples.length === 0 || saveSamples.length === 0) {
    return { status: 'NOT_RUN', reason: 'NO_CAPTURE_METRICS' };
  }
  const open = summarizeLatencies(openSamples);
  const save = summarizeLatencies(saveSamples);
  return {
    status:
      evaluateLatencyStatus(open.p95, NFR_THRESHOLDS.captureOpenMs) === 'PASSED' &&
      evaluateLatencyStatus(save.p95, NFR_THRESHOLDS.captureSaveMs) === 'PASSED'
        ? 'PASSED'
        : 'FAILED',
    captureOpen: {
      ...open,
      thresholdMs: NFR_THRESHOLDS.captureOpenMs,
      status: evaluateLatencyStatus(open.p95, NFR_THRESHOLDS.captureOpenMs),
    },
    captureSave: {
      ...save,
      thresholdMs: NFR_THRESHOLDS.captureSaveMs,
      status: evaluateLatencyStatus(save.p95, NFR_THRESHOLDS.captureSaveMs),
    },
  };
}

export function buildNfrReport({
  hybridSearch = { status: 'NOT_RUN', durations: [] },
  textSearch = { status: 'NOT_RUN', samples: [] },
  vectorSearch = { status: 'NOT_RUN', samples: [] },
  tier1Cost = summarizeTier1Cost([]),
  capture = { status: 'NOT_RUN', reason: 'NO_CAPTURE_METRICS' },
} = {}) {
  const hybridSummary = summarizeLatencies(hybridSearch.durations ?? []);
  const textSummary = summarizeLatencies(textSearch.durations ?? []);
  const vectorSummary = summarizeLatencies(vectorSearch.durations ?? []);
  const hybridStatus = evaluateLatencyStatus(
    hybridSummary.p95,
    NFR_THRESHOLDS.hybridSearchP95Ms,
  );
  const textStatus = evaluateLatencyStatus(textSummary.p95, NFR_THRESHOLDS.hybridSearchP95Ms);
  const vectorStatus = evaluateLatencyStatus(vectorSummary.p95, NFR_THRESHOLDS.hybridSearchP95Ms);

  return {
    generatedAt: new Date().toISOString(),
    thresholds: { ...NFR_THRESHOLDS },
    nfrPerf01Capture: capture,
    nfrPerf02HybridSearch: {
      status: hybridStatus,
      reason:
        hybridStatus === 'NOT_RUN'
          ? 'HYBRID_SEARCH_NOT_MEASURED'
          : hybridStatus === 'FAILED'
            ? 'HYBRID_SEARCH_P95_EXCEEDED'
            : null,
      thresholdMs: NFR_THRESHOLDS.hybridSearchP95Ms,
      p95Ms: hybridSummary.p95,
      hybridSearch: {
        ...hybridSummary,
        thresholdMs: NFR_THRESHOLDS.hybridSearchP95Ms,
        status: hybridStatus,
      },
      textSearch: {
        ...textSummary,
        thresholdMs: NFR_THRESHOLDS.hybridSearchP95Ms,
        status: textStatus,
      },
      vectorSearch: {
        ...vectorSummary,
        thresholdMs: NFR_THRESHOLDS.hybridSearchP95Ms,
        status: vectorStatus,
      },
      note: 'Birleşik hybrid (metin GIN + HNSW vektör, RRF) hybrid_search_nodes RPC üzerinden ölçülür; text/vector bileşenleri bağlam içindir.',
    },
    nfrCost01Tier1: tier1Cost,
  };
}

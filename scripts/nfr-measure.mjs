#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import {
  NFR_DEFAULTS,
  buildFirstWorkspaceQueryUrl,
  buildHybridSearchRpcUrl,
  buildNfrReport,
  buildTextSearchQueryUrl,
  buildVectorSearchRpcUrl,
  fetchTier1CostRows,
  measureHttpRequest,
  parseCaptureMetricsFile,
  parseNfrMeasureArgs,
  summarizeTier1Cost,
} from './nfr-measure-lib.mjs';

const args = parseNfrMeasureArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Kullanim: node scripts/nfr-measure.mjs [--mode=all|search|cost] [--samples=<1-200>] [--warmup=<0-50>] [--query=<metin>] [--workspace-id=<uuid>] [--capture-file=<json>]

Ortam:
  SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL  Supabase proje URL'i.
  SUPABASE_SERVICE_ROLE_KEY               ai_analyses ve arama olcumu icin.

Cikti: JSON rapor; olculemeyen metrikler NOT_RUN, uygulanmamis hedefler FAILED kalir.
`);
  process.exit(0);
}

if (args.error) {
  console.error(`[nfr-measure] ${args.error}`);
  process.exit(2);
}

const supabaseUrl = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
  .trim()
  .replace(/\/+$/, '');
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
const headers = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  Accept: 'application/json',
  'content-type': 'application/json',
};

let capture = { status: 'NOT_RUN', reason: 'NO_CAPTURE_METRICS' };
if (args.captureFile) {
  try {
    capture = parseCaptureMetricsFile(JSON.parse(readFileSync(args.captureFile, 'utf8')));
  } catch {
    capture = { status: 'NOT_RUN', reason: 'CAPTURE_FILE_INVALID' };
  }
}

let textSearch = { status: 'NOT_RUN', durations: [] };
let vectorSearch = { status: 'NOT_RUN', durations: [] };
let hybridSearch = { status: 'NOT_RUN', durations: [] };
let tier1Cost = summarizeTier1Cost([]);

try {
  if (!supabaseUrl || !serviceKey) {
    console.error('[nfr-measure] SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY eksik; olcumler NOT_RUN.');
    console.log(
      `[nfr-measure] ${JSON.stringify(buildNfrReport({ textSearch, vectorSearch, tier1Cost, capture }), null, 2)}`,
    );
    process.exit(0);
  }

  if (args.mode === 'all' || args.mode === 'cost') {
    const rows = await fetchTier1CostRows({ supabaseUrl, serviceKey, limit: 500 });
    tier1Cost = summarizeTier1Cost(rows);
  }

  if (args.mode === 'all' || args.mode === 'search') {
    const textDurations = await measureHttpRequest({
      url: buildTextSearchQueryUrl({
        supabaseUrl,
        query: args.query,
        limit: NFR_DEFAULTS.limit,
      }),
      init: { method: 'GET', headers },
      warmup: args.warmup,
      samples: args.samples,
    });
    textSearch = { status: 'MEASURED', durations: textDurations };

    try {
      let workspaceId = args.workspaceId;
      if (!workspaceId) {
        const workspaceResponse = await fetch(buildFirstWorkspaceQueryUrl({ supabaseUrl }), {
          method: 'GET',
          headers,
          signal: AbortSignal.timeout(15000),
        });
        if (workspaceResponse.ok) {
          const rows = await workspaceResponse.json();
          workspaceId = Array.isArray(rows) && typeof rows[0]?.id === 'string' ? rows[0].id : null;
        }
      }
      if (workspaceId) {
        const embedding = Array.from({ length: 1536 }, (_, index) => ((index % 10) + 1) / 1000);
        try {
          const vectorDurations = await measureHttpRequest({
            url: buildVectorSearchRpcUrl({ supabaseUrl }),
            init: {
              method: 'POST',
              headers,
              body: JSON.stringify({
                p_workspace_id: workspaceId,
                p_query_embedding: embedding,
                p_similarity_threshold: 0.65,
                p_match_count: 8,
              }),
            },
            warmup: args.warmup,
            samples: args.samples,
          });
          vectorSearch = { status: 'MEASURED', durations: vectorDurations };
        } catch (error) {
          vectorSearch = {
            status: 'NOT_RUN',
            durations: [],
            reason: error instanceof Error ? error.message : 'VECTOR_BENCHMARK_FAILED',
          };
        }

        try {
          const hybridDurations = await measureHttpRequest({
            url: buildHybridSearchRpcUrl({ supabaseUrl }),
            init: {
              method: 'POST',
              headers,
              body: JSON.stringify({
                p_workspace_id: workspaceId,
                p_query: args.query,
                p_query_embedding: embedding,
                p_similarity_threshold: 0.65,
                p_match_count: 8,
              }),
            },
            warmup: args.warmup,
            samples: args.samples,
          });
          hybridSearch = { status: 'MEASURED', durations: hybridDurations };
        } catch (error) {
          hybridSearch = {
            status: 'NOT_RUN',
            durations: [],
            reason: error instanceof Error ? error.message : 'HYBRID_BENCHMARK_FAILED',
          };
        }
      }
    } catch (error) {
      vectorSearch = {
        status: 'NOT_RUN',
        durations: [],
        reason: error instanceof Error ? error.message : 'VECTOR_BENCHMARK_FAILED',
      };
      hybridSearch = {
        status: 'NOT_RUN',
        durations: [],
        reason: error instanceof Error ? error.message : 'HYBRID_BENCHMARK_FAILED',
      };
    }
  }

  const report = buildNfrReport({ hybridSearch, textSearch, vectorSearch, tier1Cost, capture });
  console.log(`[nfr-measure] ${JSON.stringify(report, null, 2)}`);
} catch (error) {
  console.error(
    `[nfr-measure] hata: ${error instanceof Error ? error.message : 'NFR_MEASURE_FAILED'}`,
  );
  process.exit(1);
}

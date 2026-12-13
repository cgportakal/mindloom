#!/usr/bin/env node
import {
  isRetryableStatus,
  nextDelayMs,
  parseWorkerArgs,
  shouldStopForStatus,
} from './ai-worker-lib.mjs';

const args = parseWorkerArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Kullanim: node scripts/media-worker.mjs [--once] [--interval=<saniye>]

  --once            Tek sefer calisir (cron/Task Scheduler icin).
  --interval=<sn>   Dongu araligi (5-3600, varsayilan 60).

Ortam:
  MEDIA_WORKER_URL     Varsayilan: http://127.0.0.1:3000/api/media/worker
  AI_WORKER_SECRET     /api/media/worker ile ayni sir (zorunlu).
`);
  process.exit(0);
}

if (args.error) {
  console.error(`[media-worker] ${args.error}`);
  process.exit(2);
}

const workerUrl = (process.env.MEDIA_WORKER_URL ?? 'http://127.0.0.1:3000/api/media/worker').trim();
const workerSecret = (process.env.AI_WORKER_SECRET ?? '').trim();

if (!workerSecret) {
  console.error('[media-worker] AI_WORKER_SECRET tanimli degil. Web tarafiyle ayni sirri verin.');
  process.exit(2);
}

let stopping = false;
let failures = 0;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopping = true;
    console.log('[media-worker] kapatma sinyali alindi, dongu durduruluyor.');
  });
}

async function runOnce() {
  let response;
  try {
    response = await fetch(workerUrl, {
      method: 'POST',
      headers: {
        'x-mindloom-worker-secret': workerSecret,
        'content-type': 'application/json',
      },
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    return {
      ok: false,
      retryable: true,
      detail: error instanceof Error ? error.message : 'FETCH_FAILED',
    };
  }

  const text = await response.text();
  if (!response.ok) {
    return {
      ok: false,
      retryable: isRetryableStatus(response.status),
      stop: shouldStopForStatus(response.status) || !isRetryableStatus(response.status),
      detail: `HTTP_${response.status}: ${text.slice(0, 200)}`,
    };
  }

  try {
    return { ok: true, result: JSON.parse(text) };
  } catch {
    return { ok: false, retryable: false, stop: true, detail: 'INVALID_JSON' };
  }
}

async function main() {
  do {
    const outcome = await runOnce();

    if (outcome.ok) {
      failures = 0;
      console.log(
        `[media-worker] ${JSON.stringify({ at: new Date().toISOString(), ...outcome.result })}`,
      );
    } else {
      failures += 1;
      console.error(`[media-worker] hata: ${outcome.detail}`);
      if (outcome.stop || (args.once && !outcome.retryable)) {
        process.exit(1);
      }
    }

    if (args.once || stopping) {
      process.exit(outcome.ok ? 0 : 1);
    }

    const delay = nextDelayMs(failures, args.intervalSeconds * 1000);
    await new Promise((resolve) => setTimeout(resolve, delay));
  } while (!stopping);

  process.exit(0);
}

await main();

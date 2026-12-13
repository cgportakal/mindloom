#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { nextDelayMs, parseWorkerArgs } from './ai-worker-lib.mjs';
import {
  WORKER_ENDPOINTS,
  buildEndpointUrl,
  exitCodeForRun,
  normalizeBaseUrl,
  selectWorkers,
  summarizeRun,
} from './workers-lib.mjs';

const args = parseWorkerArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Kullanim: node scripts/workers.mjs [--once] [--interval=<saniye>]

  --once            Tek tur calisir (Task Scheduler/cron icin).
  --interval=<sn>   Dongu araligi (5-3600, varsayilan 60).

Ortam:
  AI_WORKER_SECRET    Worker uclarindaki sir (zorunlu).
  WORKER_URL_BASE     Varsayilan: http://127.0.0.1:3000
  WORKERS             Varsayilan: ai,media,embed,reminders (alt kume secilebilir)
  WORKER_ENV_FILE     Varsayilan: apps/web/.env.local (varsa yuklenir)
`);
  process.exit(0);
}

if (args.error) {
  console.error(`[workers] ${args.error}`);
  process.exit(2);
}

const envFile = (process.env.WORKER_ENV_FILE ?? 'apps/web/.env.local').trim();
if (envFile && existsSync(envFile) && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(envFile);
  } catch {
    // Eksik/bozuk env dosyasi CLI'yi durdurmaz; zorunlu degiskenler asagida kontrol edilir.
  }
}

let selected;
try {
  selected = selectWorkers(process.env.WORKERS);
} catch (error) {
  console.error(`[workers] ${error instanceof Error ? error.message : 'INVALID_WORKERS'}`);
  process.exit(2);
}

const baseUrl = normalizeBaseUrl(process.env.WORKER_URL_BASE);
const workerSecret = (process.env.AI_WORKER_SECRET ?? '').trim();

if (!workerSecret) {
  console.error('[workers] AI_WORKER_SECRET tanimli degil (apps/web/.env.local).');
  process.exit(2);
}

const timeoutMs = Number(process.env.WORKER_TIMEOUT_MS ?? '150000');

let stopping = false;
let failures = 0;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopping = true;
    console.log('[workers] kapatma sinyali alindi.');
  });
}

async function callEndpoint(endpoint) {
  try {
    const response = await fetch(buildEndpointUrl(baseUrl, endpoint.path), {
      method: 'POST',
      headers: {
        'x-mindloom-worker-secret': workerSecret,
        'content-type': 'application/json',
      },
      signal: AbortSignal.timeout(timeoutMs),
    });

    const text = await response.text();
    let result = null;
    try {
      result = text ? JSON.parse(text) : null;
    } catch {
      result = { raw: text.slice(0, 200) };
    }

    return {
      ok: response.ok,
      status: response.status,
      result,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      result: { error: error instanceof Error ? error.message : 'FETCH_FAILED' },
    };
  }
}

function runReminderPush() {
  const script = 'scripts/reminder-push.mjs';
  if (!existsSync(script)) {
    return { ok: false, status: 0, result: { error: 'REMINDER_SCRIPT_MISSING' } };
  }

  const child = spawnSync(process.execPath, [script, '--once'], {
    env: process.env,
    encoding: 'utf8',
    timeout: timeoutMs,
  });

  if (child.status !== 0) {
    console.error(`[workers] reminder: ${(child.stderr ?? '').trim().slice(0, 300)}`);
  }

  return {
    ok: child.status === 0,
    status: child.status ?? 0,
    result: { output: (child.stdout ?? '').trim().split('\n').slice(-1)[0] ?? '' },
  };
}

async function runTick() {
  const results = [];
  const details = {};

  for (const endpoint of WORKER_ENDPOINTS) {
    if (!selected.has(endpoint.name)) {
      continue;
    }
    const outcome = await callEndpoint(endpoint);
    results.push(outcome);
    details[endpoint.name] = outcome.ok ? outcome.result : { status: outcome.status, ...outcome.result };
  }

  let reminders = null;
  if (selected.has('reminders')) {
    reminders = runReminderPush();
    results.push(reminders);
    details.reminders = reminders.ok ? reminders.result : { status: reminders.status, ...reminders.result };
  }

  const summary = summarizeRun(results);
  console.log(
    `[workers] ${JSON.stringify({
      at: new Date().toISOString(),
      attempted: summary.attempted,
      succeeded: summary.succeeded,
      failed: summary.failed,
      workers: details,
    })}`,
  );

  return { results, summary };
}

async function main() {
  do {
    let tick;
    try {
      tick = await runTick();
    } catch (error) {
      console.error(`[workers] ${error instanceof Error ? error.message : 'TICK_FAILED'}`);
      tick = { results: [{ ok: false }], summary: { allFailed: true } };
    }

    failures = tick.summary.allFailed ? failures + 1 : 0;

    if (args.once || stopping) {
      process.exit(exitCodeForRun(tick.results));
    }

    const delay = nextDelayMs(failures, args.intervalSeconds * 1000);
    await new Promise((resolve) => setTimeout(resolve, delay));
  } while (!stopping);

  process.exit(0);
}

await main();

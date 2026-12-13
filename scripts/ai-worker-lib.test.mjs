import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isRetryableStatus,
  nextDelayMs,
  parseWorkerArgs,
  shouldStopForStatus,
} from './ai-worker-lib.mjs';

test('parseWorkerArgs defaults to a looped 60 second interval', () => {
  assert.deepEqual(parseWorkerArgs([]), {
    once: false,
    intervalSeconds: 60,
    help: false,
    error: null,
  });
});

test('parseWorkerArgs accepts --once and interval variants', () => {
  assert.equal(parseWorkerArgs(['--once']).once, true);
  assert.equal(parseWorkerArgs(['--interval=45']).intervalSeconds, 45);
  assert.equal(parseWorkerArgs(['--interval', '30']).intervalSeconds, 30);
  assert.equal(parseWorkerArgs(['-h']).help, true);
});

test('parseWorkerArgs rejects invalid intervals and unknown flags', () => {
  assert.match(parseWorkerArgs(['--interval=2']).error ?? '', /INVALID_INTERVAL/);
  assert.match(parseWorkerArgs(['--interval=99999']).error ?? '', /INVALID_INTERVAL/);
  assert.match(parseWorkerArgs(['--nope']).error ?? '', /UNKNOWN_ARGUMENT/);
});

test('nextDelayMs grows exponentially but caps at five minutes', () => {
  assert.equal(nextDelayMs(0, 60_000), 60_000);
  assert.equal(nextDelayMs(1, 60_000), 120_000);
  assert.equal(nextDelayMs(2, 60_000), 240_000);
  assert.equal(nextDelayMs(10, 60_000), 300_000);
  assert.equal(nextDelayMs(0, 100), 1_000);
});

test('status helpers separate retryable and auth errors', () => {
  assert.equal(isRetryableStatus(429), true);
  assert.equal(isRetryableStatus(500), true);
  assert.equal(isRetryableStatus(400), false);
  assert.equal(shouldStopForStatus(401), true);
  assert.equal(shouldStopForStatus(403), true);
  assert.equal(shouldStopForStatus(500), false);
});

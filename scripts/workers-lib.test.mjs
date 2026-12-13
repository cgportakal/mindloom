import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_WORKER_BASE_URL,
  buildEndpointUrl,
  exitCodeForRun,
  normalizeBaseUrl,
  selectWorkers,
  summarizeRun,
} from './workers-lib.mjs';

test('selectWorkers defaults to every worker', () => {
  assert.deepEqual([...selectWorkers(undefined)].sort(), ['ai', 'embed', 'media', 'reminders']);
  assert.deepEqual([...selectWorkers('  ')].sort(), ['ai', 'embed', 'media', 'reminders']);
});

test('selectWorkers parses a filtered list', () => {
  assert.deepEqual([...selectWorkers('ai, media')].sort(), ['ai', 'media']);
  assert.deepEqual([...selectWorkers('REMINDERS')], ['reminders']);
});

test('selectWorkers rejects unknown names', () => {
  assert.throws(() => selectWorkers('ai,nope'), /UNKNOWN_WORKER/);
});

test('normalizeBaseUrl trims trailing slashes and applies the default', () => {
  assert.equal(normalizeBaseUrl('http://localhost:3000///'), 'http://localhost:3000');
  assert.equal(normalizeBaseUrl('  '), DEFAULT_WORKER_BASE_URL);
});

test('buildEndpointUrl joins base and path', () => {
  assert.equal(buildEndpointUrl('http://localhost:3000/', '/api/ai/worker'), 'http://localhost:3000/api/ai/worker');
  assert.equal(buildEndpointUrl('http://x', 'api/media/worker'), 'http://x/api/media/worker');
});

test('summarizeRun counts successes and detects total failure', () => {
  assert.deepEqual(summarizeRun([{ ok: true }, { ok: false }]), {
    attempted: 2,
    succeeded: 1,
    failed: 1,
    allFailed: false,
  });

  assert.deepEqual(summarizeRun([{ ok: false }]), {
    attempted: 1,
    succeeded: 0,
    failed: 1,
    allFailed: true,
  });

  assert.equal(summarizeRun([]).allFailed, false);
});

test('exitCodeForRun fails only when everything failed', () => {
  assert.equal(exitCodeForRun([{ ok: true }, { ok: false }]), 0);
  assert.equal(exitCodeForRun([{ ok: false }, { ok: false }]), 1);
  assert.equal(exitCodeForRun([]), 0);
});

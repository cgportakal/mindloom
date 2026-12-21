import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PUSH_BATCH_SIZE,
  buildNodeTitlesQuery,
  buildPushMessages,
  chunkMessages,
  countTickets,
} from './reminder-push-lib.mjs';

test('buildPushMessages creates one message per device token', () => {
  const reminders = [{ id: 'r1', node_id: 'n1', user_id: 'u1' }];
  const tokens = new Map([['u1', ['ExponentPushToken[a]', 'ExponentPushToken[b]']]]);
  const titles = new Map([['n1', 'Fikir']]);

  const messages = buildPushMessages(reminders, tokens, titles, 'Zamanı geldi');

  assert.equal(messages.length, 2);
  assert.deepEqual(messages[0].data, { nodeId: 'n1', reminderId: 'r1' });
  assert.equal(messages[0].title, 'Fikir');
  assert.equal(messages[0].channelId, 'reminders');
});

test('buildPushMessages skips users without tokens', () => {
  const reminders = [{ id: 'r1', node_id: 'n1', user_id: 'u1' }];
  assert.deepEqual(buildPushMessages(reminders, new Map(), new Map(), 'x'), []);
});

test('buildPushMessages falls back to generic title for missing/vault nodes', () => {
  const reminders = [{ id: 'r1', node_id: 'vault-node', user_id: 'u1' }];
  const tokens = new Map([['u1', ['ExponentPushToken[a]']]]);

  const messages = buildPushMessages(reminders, tokens, new Map(), 'Zamanı geldi');

  assert.equal(messages.length, 1);
  assert.equal(messages[0].title, 'MindLoom');
});

test('buildNodeTitlesQuery excludes vault nodes', () => {
  const query = buildNodeTitlesQuery(['node/a', 'node-b']);
  assert.match(query, /is_vault=eq\.false/);
  assert.match(query, /id=in\.\(node%2Fa,node-b\)/);
});

test('chunkMessages respects the Expo batch limit', () => {
  const messages = Array.from({ length: PUSH_BATCH_SIZE + 5 }, (_, index) => ({ id: index }));
  const chunks = chunkMessages(messages);
  assert.equal(chunks.length, 2);
  assert.equal(chunks[0].length, PUSH_BATCH_SIZE);
  assert.equal(chunks[1].length, 5);
});

test('countTickets separates ok and failed tickets', () => {
  assert.deepEqual(
    countTickets({ data: [{ status: 'ok' }, { status: 'error' }, { status: 'ok' }] }),
    { ok: 2, failed: 1 },
  );
  assert.deepEqual(countTickets(null), { ok: 0, failed: 0 });
});

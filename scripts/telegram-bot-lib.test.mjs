import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCaptureRows,
  captureMutationId,
  classifyMessage,
  extensionForMime,
  isTelegramMediaTooLarge,
  nextOffset,
  normalizeLinkCode,
  parseStartCommand,
  parseTelegramPollTimeout,
  replyPreview,
  TELEGRAM_MAX_MEDIA_BYTES,
} from './telegram-bot-lib.mjs';

test('parseStartCommand reads an optional code', () => {
  assert.deepEqual(parseStartCommand('/start ABC123'), { code: 'ABC123' });
  assert.deepEqual(parseStartCommand('/start@MindLoomBot XYZ-9'), { code: 'XYZ-9' });
  assert.deepEqual(parseStartCommand('/start'), { code: null });
  assert.equal(parseStartCommand('merhaba'), null);
});

test('classifyMessage separates text, commands and captions', () => {
  assert.deepEqual(classifyMessage({ text: ' kahve fikri ' }), {
    kind: 'text',
    text: 'kahve fikri',
  });
  assert.deepEqual(classifyMessage({ text: '/start CODE1' }), { kind: 'command', code: 'CODE1' });
  assert.equal(classifyMessage({}).kind, 'unsupported');
});

test('classifyMessage picks the largest photo', () => {
  const message = {
    photo: [
      { file_id: 'small', width: 90, height: 90 },
      { file_id: 'big', width: 900, height: 900 },
    ],
    caption: ' menü ',
  };

  assert.deepEqual(classifyMessage(message), {
    kind: 'photo',
    fileId: 'big',
    mimeType: 'image/jpeg',
    caption: 'menü',
  });
});

test('classifyMessage handles voice and audio documents', () => {
  assert.deepEqual(
    classifyMessage({ voice: { file_id: 'v1', mime_type: 'audio/ogg' } }),
    { kind: 'audio', fileId: 'v1', mimeType: 'audio/ogg', caption: '' },
  );

  assert.deepEqual(
    classifyMessage({ document: { file_id: 'd1', mime_type: 'audio/mp4' } }),
    { kind: 'audio', fileId: 'd1', mimeType: 'audio/mp4', caption: '' },
  );

  assert.equal(
    classifyMessage({ document: { file_id: 'p1', mime_type: 'application/zip' } }).kind,
    'unsupported',
  );
});

test('classifyMessage accepts documents', () => {
  assert.deepEqual(
    classifyMessage({
      document: {
        file_id: 'doc1',
        mime_type: 'application/pdf',
        file_name: 'rapor.pdf',
        file_size: 1024,
      },
      caption: ' rapor ',
    }),
    {
      kind: 'document',
      fileId: 'doc1',
      mimeType: 'application/pdf',
      fileName: 'rapor.pdf',
      fileSize: 1024,
      caption: 'rapor',
    },
  );

  assert.equal(
    classifyMessage({
      document: { file_id: 'doc2', mime_type: 'application/octet-stream', file_name: 'tablo.xlsx' },
    }).mimeType,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
});

test('extensionForMime maps supported types', () => {
  assert.equal(extensionForMime('image/png'), '.png');
  assert.equal(extensionForMime('audio/ogg'), '.ogg');
  assert.equal(extensionForMime('application/pdf'), '.pdf');
  assert.equal(extensionForMime('application/zip'), '.bin');
});

test('buildCaptureRows creates node and timeline rows for text', () => {
  const rows = buildCaptureRows({
    workspaceId: 'ws',
    userId: 'user',
    chatId: 42,
    updateId: 7,
    classified: { kind: 'text', text: 'Kadıköy kafe fikri' },
    now: new Date('2026-12-13T18:00:00.000Z'),
  });

  assert.equal(rows.mutationId, 'tg:42:7');
  assert.equal(rows.node.client_mutation_id, 'tg:42:7');
  assert.equal(rows.node.capture_source, 'telegram_bot');
  assert.equal(rows.node.current_content_md, 'Kadıköy kafe fikri');
  assert.equal(rows.timeline.entry_type, 'text_note');
  assert.equal(rows.timeline.structured_payload.channel, 'telegram');
  assert.equal(rows.media, null);
});

test('buildCaptureRows adds media metadata for voice and photos', () => {
  const voice = buildCaptureRows({
    workspaceId: 'ws',
    userId: 'user',
    chatId: 1,
    updateId: 2,
    classified: { kind: 'audio', fileId: 'f', mimeType: 'audio/ogg', caption: '' },
  });
  assert.equal(voice.timeline.entry_type, 'voice_memo');
  assert.deepEqual(voice.media, {
    fileId: 'f',
    mimeType: 'audio/ogg',
    bucket: 'audio-notes',
    extension: '.ogg',
    fileName: null,
    fileSize: null,
  });

  const photo = buildCaptureRows({
    workspaceId: 'ws',
    userId: 'user',
    chatId: 1,
    updateId: 3,
    classified: { kind: 'photo', fileId: 'p', mimeType: 'image/jpeg', caption: 'fiş' },
  });
  assert.equal(photo.timeline.entry_type, 'image_capture');
  assert.equal(photo.node.current_content_md, 'fiş');
  assert.equal(photo.media.bucket, 'visual-captures');
});

test('buildCaptureRows treats documents as document_capture', () => {
  const doc = buildCaptureRows({
    workspaceId: 'ws',
    userId: 'user',
    chatId: 1,
    updateId: 4,
    classified: {
      kind: 'document',
      fileId: 'd',
      mimeType: 'application/pdf',
      fileName: 'sozlesme.pdf',
      fileSize: 2048,
      caption: 'sözleşme',
    },
  });

  assert.equal(doc.timeline.entry_type, 'document_capture');
  assert.equal(doc.node.current_content_md, 'sözleşme');
  assert.deepEqual(doc.media, {
    fileId: 'd',
    mimeType: 'application/pdf',
    bucket: 'documents',
    extension: '.pdf',
    fileName: 'sozlesme.pdf',
    fileSize: 2048,
  });
});

test('nextOffset advances past the highest update id', () => {
  assert.equal(nextOffset([{ update_id: 3 }, { update_id: 9 }]), 10);
  assert.equal(nextOffset([]), null);
});

test('replyPreview collapses whitespace and truncates', () => {
  assert.equal(replyPreview('  bir   iki  '), 'bir iki');
  assert.equal(replyPreview('a'.repeat(70)).length, 60);
  assert.equal(captureMutationId(9, 5), 'tg:9:5');
});


test('normalizeLinkCode strips separators and uppercases', () => {
  assert.equal(normalizeLinkCode('ab-cD 12'), 'ABCD12');
  assert.equal(normalizeLinkCode(' mixed_Case-42 '), 'MIXEDCASE42');
  assert.equal(normalizeLinkCode(null), '');
});

test('parseTelegramPollTimeout falls back for non-finite values', () => {
  assert.equal(parseTelegramPollTimeout(undefined), 25);
  assert.equal(parseTelegramPollTimeout('abc'), 25);
  assert.equal(parseTelegramPollTimeout('-1'), 25);
  assert.equal(parseTelegramPollTimeout('10'), 10);
});

test('isTelegramMediaTooLarge rejects files over the 25 MB limit', () => {
  assert.equal(isTelegramMediaTooLarge({ file_size: TELEGRAM_MAX_MEDIA_BYTES }), false);
  assert.equal(isTelegramMediaTooLarge({ file_size: TELEGRAM_MAX_MEDIA_BYTES + 1 }), true);
  assert.equal(isTelegramMediaTooLarge({}), false);
});

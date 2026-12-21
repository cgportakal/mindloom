#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import { isRetryableStatus, nextDelayMs, parseWorkerArgs } from './ai-worker-lib.mjs';
import {
  buildCaptureRows,
  classifyMessage,
  isTelegramMediaTooLarge,
  nextOffset,
  normalizeLinkCode,
  parseTelegramPollTimeout,
  replyPreview,
} from './telegram-bot-lib.mjs';

const args = parseWorkerArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Kullanim: node scripts/telegram-bot.mjs [--once]

  --once   Bekleyen guncellemeleri bir kez isler (webhook'suz test).

Ortam (apps/web/.env.local):
  TELEGRAM_BOT_TOKEN        BotFather token (zorunlu).
  TELEGRAM_BOT_USERNAME     Opsiyonel; arayuzde gosterilir.
  CHANNEL_LINK_SECRET       Baglama kodu HMAC sirri (zorunlu).
  SUPABASE_SERVICE_ROLE_KEY Sunucu anahtari (zorunlu).
  TELEGRAM_API_BASE         Varsayilan https://api.telegram.org
  TELEGRAM_POLL_TIMEOUT     Uzun yoklama saniyesi (varsayilan 25).
`);
  process.exit(0);
}

if (args.error) {
  console.error(`[telegram-bot] ${args.error}`);
  process.exit(2);
}

const envFile = process.env.TELEGRAM_ENV_FILE ?? 'apps/web/.env.local';
if (envFile && existsSync(envFile) && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(envFile);
  } catch {
    // Zorunlu degiskenler asagida kontrol edilir.
  }
}

const token = (process.env.TELEGRAM_BOT_TOKEN ?? '').trim();
const linkSecret = (process.env.CHANNEL_LINK_SECRET ?? '').trim();
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
const supabaseUrl = (
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  'http://127.0.0.1:54321'
).replace(/\/$/, '');
const apiBase = (process.env.TELEGRAM_API_BASE ?? 'https://api.telegram.org').replace(/\/$/, '');
const pollTimeout = parseTelegramPollTimeout(process.env.TELEGRAM_POLL_TIMEOUT);

if (!token || !linkSecret || !serviceKey) {
  console.error(
    '[telegram-bot] TELEGRAM_BOT_TOKEN, CHANNEL_LINK_SECRET ve SUPABASE_SERVICE_ROLE_KEY zorunlu.',
  );
  process.exit(2);
}

const restHeaders = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
};

function log(event, data = {}) {
  console.log(`[telegram-bot] ${JSON.stringify({ at: new Date().toISOString(), event, ...data })}`);
}

async function telegram(method, payload = {}) {
  const response = await fetch(`${apiBase}/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(40_000),
  });

  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.ok) {
    throw new Error(`TELEGRAM_${method}_FAILED:${response.status}`);
  }
  return body.result;
}

async function rest(path, options = {}) {
  return fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...options,
    headers: { ...restHeaders, ...(options.headers ?? {}) },
  });
}

async function sendMessage(chatId, text) {
  await telegram('sendMessage', { chat_id: chatId, text, disable_web_page_preview: true });
}

function linkCodeHash(code) {
  return createHmac('sha256', linkSecret).update(normalizeLinkCode(code)).digest('hex');
}

async function resolveIdentity(chatId) {
  const response = await rest(
    `external_identities?channel=eq.telegram&external_user_id=eq.${encodeURIComponent(
      String(chatId),
    )}&is_verified=eq.true&select=workspace_id,user_id&limit=1`,
  );
  if (!response.ok) {
    return null;
  }
  const rows = await response.json();
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

async function consumeLinkChallenge(code, message) {
  const nowIso = new Date().toISOString();
  const response = await rest(
    `external_identity_link_challenges?channel=eq.telegram&challenge_code_hash=eq.${linkCodeHash(
      code,
    )}&consumed_at=is.null&expires_at=gt.${encodeURIComponent(
      nowIso,
    )}&select=id,workspace_id,user_id&limit=1`,
  );

  if (!response.ok) {
    return null;
  }

  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    return null;
  }

  const challenge = rows[0];
  const chatId = message.chat?.id;
  const username = message.from?.username ?? null;

  const patch = await rest(`external_identity_link_challenges?id=eq.${challenge.id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({
      consumed_at: nowIso,
      external_user_id: String(chatId),
      external_username: username,
    }),
  });

  if (!patch.ok) {
    return null;
  }

  const identity = await rest('external_identities?on_conflict=channel,external_user_id', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify({
      workspace_id: challenge.workspace_id,
      user_id: challenge.user_id,
      channel: 'telegram',
      external_user_id: String(chatId),
      external_username: username,
      is_verified: true,
      verified_at: nowIso,
    }),
  });

  if (!identity.ok) {
    return null;
  }

  return challenge;
}

async function insertNode(rows) {
  const response = await rest('mind_nodes?on_conflict=workspace_id,client_mutation_id', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Prefer: 'resolution=ignore-duplicates,return=representation',
    },
    body: JSON.stringify(rows.node),
  });

  if (!response.ok) {
    throw new Error(`NODE_INSERT_FAILED:${response.status}`);
  }

  const created = await response.json();
  if (Array.isArray(created) && created.length > 0) {
    return created[0];
  }

  const existing = await rest(
    `mind_nodes?workspace_id=eq.${rows.node.workspace_id}&client_mutation_id=eq.${encodeURIComponent(
      rows.node.client_mutation_id,
    )}&select=id,workspace_id&limit=1`,
  );

  if (!existing.ok) {
    throw new Error('NODE_LOOKUP_FAILED');
  }

  const found = await existing.json();
  if (!Array.isArray(found) || found.length === 0) {
    throw new Error('NODE_LOOKUP_EMPTY');
  }

  return found[0];
}

async function insertTimeline(rows, nodeId) {
  const response = await rest('timeline_entries?on_conflict=node_id,client_mutation_id', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Prefer: 'resolution=ignore-duplicates,return=representation',
    },
    body: JSON.stringify({ ...rows.timeline, node_id: nodeId }),
  });

  if (!response.ok) {
    throw new Error(`TIMELINE_INSERT_FAILED:${response.status}`);
  }

  const created = await response.json();
  if (Array.isArray(created) && created.length > 0) {
    return created[0].id;
  }

  const existing = await rest(
    `timeline_entries?node_id=eq.${nodeId}&client_mutation_id=eq.${encodeURIComponent(
      rows.timeline.client_mutation_id,
    )}&select=id&limit=1`,
  );

  if (!existing.ok) {
    throw new Error('TIMELINE_LOOKUP_FAILED');
  }

  const found = await existing.json();
  return Array.isArray(found) && found.length > 0 ? found[0].id : null;
}

async function uploadMedia(rows, nodeId, timelineId, media, fileInfo) {
  const filePath = fileInfo?.file_path;
  if (!filePath) {
    throw new Error('TELEGRAM_FILE_PATH_MISSING');
  }

  const fileResponse = await fetch(`${apiBase}/file/bot${token}/${filePath}`, {
    signal: AbortSignal.timeout(60_000),
  });
  if (!fileResponse.ok) {
    throw new Error(`TELEGRAM_FILE_DOWNLOAD_FAILED:${fileResponse.status}`);
  }

  const bytes = Buffer.from(await fileResponse.arrayBuffer());
  const storagePath = `${rows.node.workspace_id}/${nodeId}/${rows.mutationId}${media.extension}`;

  const upload = await fetch(
    `${supabaseUrl}/storage/v1/object/${media.bucket}/${storagePath}`,
    {
      method: 'POST',
      headers: {
        ...restHeaders,
        'content-type': media.mimeType,
        'x-upsert': 'true',
      },
      body: bytes,
    },
  );

  if (!upload.ok) {
    throw new Error(`STORAGE_UPLOAD_FAILED:${upload.status}`);
  }

  const attachment = await rest('attachments?on_conflict=bucket_id,storage_path', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Prefer: 'resolution=ignore-duplicates,return=representation',
    },
    body: JSON.stringify({
      workspace_id: rows.node.workspace_id,
      node_id: nodeId,
      timeline_entry_id: timelineId,
      uploaded_by: rows.node.created_by,
      bucket_id: media.bucket,
      storage_path: storagePath,
      mime_type: media.mimeType,
      original_file_name: media.fileName ?? null,
      file_size_bytes: bytes.length,
    }),
  });

  if (!attachment.ok) {
    throw new Error(`ATTACHMENT_INSERT_FAILED:${attachment.status}`);
  }

  const inserted = await attachment.json();
  let attachmentId = Array.isArray(inserted) && inserted.length > 0 ? inserted[0].id : null;

  if (!attachmentId) {
    const existing = await rest(
      `attachments?bucket_id=eq.${media.bucket}&storage_path=eq.${encodeURIComponent(
        storagePath,
      )}&select=id&limit=1`,
    );
    if (existing.ok) {
      const found = await existing.json();
      attachmentId = Array.isArray(found) && found.length > 0 ? found[0].id : null;
    }
  }

  if (attachmentId) {
    // Trigger yalnızca kullanıcı oturumunda çalışır; service_role için açıkça kuyruğa al.
    await rest('rpc/enqueue_media_processing', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ p_attachment_id: attachmentId }),
    });
  }

  return storagePath;
}

async function processUpdate(update) {
  const message = update.message ?? update.edited_message;
  if (!message || !message.chat?.id) {
    return;
  }

  const chatId = message.chat.id;
  const classified = classifyMessage(message);

  if (classified.kind === 'command') {
    if (!classified.code) {
      await sendMessage(
        chatId,
        'Merhaba! MindLoom web arayüzünde Ayarlar → Kanallar bölümünden kod al, sonra /start KOD şeklinde yaz.',
      );
      return;
    }

    const challenge = await consumeLinkChallenge(classified.code, message);
    if (!challenge) {
      await sendMessage(chatId, 'Kod geçersiz veya süresi dolmuş. Yeni kod oluşturup tekrar dene.');
      return;
    }

    await sendMessage(chatId, 'Bağlandı! Artık bu sohbetten metin, ses ve fotoğraf gönderebilirsin.');
    log('linked', { chatId });
    return;
  }

  if (classified.kind === 'unsupported') {
    await sendMessage(chatId, 'Bu türü alamıyorum. Metin, ses kaydı veya fotoğraf gönder.');
    return;
  }

  const identity = await resolveIdentity(chatId);
  if (!identity) {
    await sendMessage(
      chatId,
      'Önce hesabını bağla: web arayüzü → Ayarlar → Kanallar → kod al → /start KOD.',
    );
    return;
  }

  const rows = buildCaptureRows({
    workspaceId: identity.workspace_id,
    userId: identity.user_id,
    chatId,
    updateId: update.update_id,
    classified,
    now: new Date(),
  });

  let mediaFileInfo = null;
  if (rows.media) {
    mediaFileInfo = await telegram('getFile', { file_id: rows.media.fileId });
    if (!mediaFileInfo?.file_path) {
      throw new Error('TELEGRAM_FILE_PATH_MISSING');
    }
    if (isTelegramMediaTooLarge(mediaFileInfo)) {
      await sendMessage(chatId, 'Medya 25 MB sınırını aşıyor; kaydedilmedi.');
      return;
    }
  }

  const node = await insertNode(rows);
  const timelineId = await insertTimeline(rows, node.id);

  if (rows.media) {
    await uploadMedia(rows, node.id, timelineId, rows.media, mediaFileInfo);
  }

  await rest('rpc/enqueue_node_processing', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ p_node_id: node.id }),
  });

  const label =
    classified.kind === 'audio'
      ? 'Ses kaydı alındı.'
      : classified.kind === 'photo'
        ? 'Fotoğraf alındı.'
        : classified.kind === 'document'
          ? 'Belge alındı, metni çıkarılıyor.'
          : `Kaydedildi: ${replyPreview(classified.text)}`;

  await sendMessage(chatId, label);
  log('captured', { chatId, kind: classified.kind, nodeId: node.id });
}

let stopping = false;
let failures = 0;
let offset = null;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopping = true;
    log('shutdown');
  });
}

async function pollOnce() {
  const timeout = args.once ? 0 : pollTimeout;
  const updates = await telegram('getUpdates', {
    offset: offset ?? undefined,
    timeout,
    allowed_updates: ['message', 'edited_message'],
  });

  for (const update of updates) {
    try {
      await processUpdate(update);
    } catch (error) {
      failures += 1;
      log('update_failed', {
        updateId: update.update_id,
        error: error instanceof Error ? error.message : 'UNKNOWN',
      });
    }
  }

  const next = nextOffset(updates);
  if (next !== null) {
    offset = next;
  }

  return updates.length;
}

async function main() {
  do {
    try {
      const count = await pollOnce();
      failures = 0;
      log('poll_ok', { updates: count, offset });
    } catch (error) {
      failures += 1;
      const status = Number(String(error?.message ?? '').split(':').pop()) || 0;
      log('poll_failed', {
        error: error instanceof Error ? error.message : 'UNKNOWN',
        status,
        retryable: status === 0 || isRetryableStatus(status),
      });

      if (args.once) {
        process.exit(1);
      }
    }

    if (args.once || stopping) {
      process.exit(failures === 0 ? 0 : 1);
    }

    await new Promise((resolve) => setTimeout(resolve, nextDelayMs(failures, 1000)));
  } while (!stopping);

  process.exit(0);
}

await main();

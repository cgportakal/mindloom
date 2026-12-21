#!/usr/bin/env node
import {
  isRetryableStatus,
  nextDelayMs,
  parseWorkerArgs,
  shouldStopForStatus,
} from './ai-worker-lib.mjs';
import {
  buildNodeTitlesQuery,
  buildPushMessages,
  chunkMessages,
  countTickets,
} from './reminder-push-lib.mjs';

const args = parseWorkerArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Kullanim: node scripts/reminder-push.mjs [--once] [--interval=<saniye>]

Ortam:
  SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL  Varsayilan: http://127.0.0.1:54321
  SUPABASE_SERVICE_ROLE_KEY              Zorunlu (sunucu sirri)
  EXPO_ACCESS_TOKEN                      Opsiyonel (Expo push guvenligi)
  PUSH_BODY                              Bildirim govdesi
`);
  process.exit(0);
}

if (args.error) {
  console.error(`[reminder-push] ${args.error}`);
  process.exit(2);
}

const supabaseUrl = (
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  'http://127.0.0.1:54321'
).replace(/\/$/, '');
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
const expoAccessToken = (process.env.EXPO_ACCESS_TOKEN ?? '').trim();
const pushBody = process.env.PUSH_BODY ?? 'Fikrini geliştirme zamanı.';
const expoPushUrl = process.env.EXPO_PUSH_URL ?? 'https://exp.host/--/api/v2/push/send';

if (!serviceKey) {
  console.error('[reminder-push] SUPABASE_SERVICE_ROLE_KEY tanimli degil.');
  process.exit(2);
}

const restHeaders = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
};

let failures = 0;
let stopping = false;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopping = true;
    console.log('[reminder-push] kapatma sinyali alindi.');
  });
}

async function rest(path, options = {}) {
  return fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...options,
    headers: { ...restHeaders, ...(options.headers ?? {}) },
  });
}

async function pushTick() {
  const nowIso = new Date().toISOString();
  const dueResponse = await rest(
    `reminders?select=id,user_id,node_id,remind_at&status=eq.pending&remind_at=lte.${encodeURIComponent(
      nowIso,
    )}&order=remind_at.asc&limit=50`,
  );

  if (!dueResponse.ok) {
    return { ok: false, status: dueResponse.status, detail: 'REMINDERS_QUERY_FAILED' };
  }

  const due = await dueResponse.json();
  if (!Array.isArray(due) || due.length === 0) {
    return { ok: true, due: 0, messages: 0, okTickets: 0, failedTickets: 0 };
  }

  const nodeIds = [...new Set(due.map((row) => row.node_id))];
  const userIds = [...new Set(due.map((row) => row.user_id))];

  const [nodesResponse, tokensResponse] = await Promise.all([
    rest(buildNodeTitlesQuery(nodeIds)),
    rest(`push_tokens?select=user_id,expo_push_token&user_id=in.(${userIds.join(',')})`),
  ]);

  if (!nodesResponse.ok || !tokensResponse.ok) {
    return { ok: false, status: 500, detail: 'LOOKUP_FAILED' };
  }

  const nodes = await nodesResponse.json();
  const tokens = await tokensResponse.json();

  const titlesByNode = new Map((nodes ?? []).map((node) => [node.id, node.title]));
  const tokensByUser = new Map();
  for (const row of tokens ?? []) {
    const list = tokensByUser.get(row.user_id) ?? [];
    list.push(row.expo_push_token);
    tokensByUser.set(row.user_id, list);
  }

  const messages = buildPushMessages(due, tokensByUser, titlesByNode, pushBody);

  let okTickets = 0;
  let failedTickets = 0;

  for (const batch of chunkMessages(messages)) {
    const pushResponse = await fetch(expoPushUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        ...(expoAccessToken ? { authorization: `Bearer ${expoAccessToken}` } : {}),
      },
      body: JSON.stringify(batch),
      signal: AbortSignal.timeout(20_000),
    });

    if (!pushResponse.ok) {
      return { ok: false, status: pushResponse.status, detail: 'EXPO_PUSH_FAILED' };
    }

    const tickets = countTickets(await pushResponse.json());
    okTickets += tickets.ok;
    failedTickets += tickets.failed;
  }

  const markResponse = await rest(`reminders?id=in.(${due.map((row) => row.id).join(',')})`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ status: 'sent', last_sent_at: nowIso }),
  });

  if (!markResponse.ok) {
    return { ok: false, status: markResponse.status, detail: 'REMINDERS_UPDATE_FAILED' };
  }

  return {
    ok: true,
    due: due.length,
    messages: messages.length,
    okTickets,
    failedTickets,
  };
}

async function main() {
  do {
    let result;
    try {
      result = await pushTick();
    } catch (error) {
      result = { ok: false, status: 0, detail: error instanceof Error ? error.message : 'FETCH_FAILED' };
    }

    if (result.ok) {
      failures = 0;
      console.log(
        `[reminder-push] ${JSON.stringify({
          at: new Date().toISOString(),
          due: result.due,
          messages: result.messages,
          ok: result.okTickets,
          failed: result.failedTickets,
        })}`,
      );
    } else {
      failures += 1;
      console.error(`[reminder-push] hata: ${result.detail} (status ${result.status})`);
      if (shouldStopForStatus(result.status) || !isRetryableStatus(result.status || 500)) {
        process.exit(1);
      }
    }

    if (args.once || stopping) {
      process.exit(result.ok ? 0 : 1);
    }

    await new Promise((resolve) =>
      setTimeout(resolve, nextDelayMs(failures, args.intervalSeconds * 1000)),
    );
  } while (!stopping);

  process.exit(0);
}

await main();

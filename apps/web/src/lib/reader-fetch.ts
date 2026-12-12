import { lookup } from 'node:dns/promises';
import { Agent, fetch as undiciFetch, type Response as UndiciResponse } from 'undici';
import {
  ARTICLE_FETCH_TIMEOUT_MS,
  MAX_ARTICLE_BYTES,
  extractArticle,
  isBlockedIpAddress,
  normalizeArticleUrl,
  type ExtractedArticle,
} from './reader';

export type ArticleFetchError =
  | 'BLOCKED_HOST'
  | 'FETCH_FAILED'
  | 'TOO_LARGE'
  | 'NOT_HTML'
  | 'EXTRACT_FAILED';

export type ArticleFetchResult =
  | { ok: true; article: ExtractedArticle; finalUrl: string }
  | { ok: false; code: ArticleFetchError };

interface ResolvedHost {
  address: string;
  family: number;
}

const REDIRECT_CODES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 4;
const IPV4_LITERAL = /^\d{1,3}(?:\.\d{1,3}){3}$/;

async function resolvePublicHost(url: URL): Promise<ResolvedHost | null> {
  const host = url.hostname.replace(/^\[|\]$/g, '');

  if (host.includes(':') || IPV4_LITERAL.test(host)) {
    return isBlockedIpAddress(host) ? null : { address: host, family: host.includes(':') ? 6 : 4 };
  }

  try {
    const addresses = await lookup(host, { all: true });
    if (!addresses.length || addresses.some((entry) => isBlockedIpAddress(entry.address))) {
      return null;
    }

    return { address: addresses[0].address, family: addresses[0].family };
  } catch {
    return null;
  }
}

/**
 * Pins DNS to the address that passed validation, closing the rebinding window
 * between the safety lookup and the actual connection.
 */
function createPinnedAgent(target: ResolvedHost): Agent {
  return new Agent({
    connect: {
      lookup: (_hostname, options, callback) => {
        if (options && options.all) {
          callback(null, [{ address: target.address, family: target.family }]);
          return;
        }

        callback(null, target.address, target.family);
      },
    },
  });
}

async function readLimited(response: UndiciResponse, limit: number): Promise<Uint8Array | null> {
  const body = response.body;
  if (!body) {
    return new Uint8Array();
  }

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      return null;
    }

    chunks.push(value);
  }

  const buffer = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return buffer;
}

export async function fetchArticle(rawUrl: URL): Promise<ArticleFetchResult> {
  const deadline = Date.now() + ARTICLE_FETCH_TIMEOUT_MS;
  let current = rawUrl;

  for (let hop = 0; hop < MAX_REDIRECTS; hop += 1) {
    const target = await resolvePublicHost(current);
    if (!target) {
      return { ok: false, code: 'BLOCKED_HOST' };
    }

    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      return { ok: false, code: 'FETCH_FAILED' };
    }

    const agent = createPinnedAgent(target);

    try {
      const response = await undiciFetch(current, {
        dispatcher: agent,
        redirect: 'manual',
        signal: AbortSignal.timeout(remaining),
        headers: {
          accept: 'text/html,application/xhtml+xml',
          'accept-encoding': 'identity',
          'user-agent': 'MindLoomReader/1.0 (+https://mindloom.app)',
        },
      });

      if (REDIRECT_CODES.has(response.status)) {
        const location = response.headers.get('location');
        await response.body?.cancel();

        if (!location) {
          return { ok: false, code: 'FETCH_FAILED' };
        }

        let next: URL;
        try {
          next = new URL(location, current);
        } catch {
          return { ok: false, code: 'FETCH_FAILED' };
        }

        const normalized = normalizeArticleUrl(next.toString());
        if (!normalized.ok) {
          return {
            ok: false,
            code: normalized.code === 'BLOCKED_HOST' ? 'BLOCKED_HOST' : 'FETCH_FAILED',
          };
        }

        current = normalized.url;
        continue;
      }

      if (!response.ok) {
        await response.body?.cancel();
        return { ok: false, code: 'FETCH_FAILED' };
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
        await response.body?.cancel();
        return { ok: false, code: 'NOT_HTML' };
      }

      const declaredLength = Number(response.headers.get('content-length') ?? '0');
      if (Number.isFinite(declaredLength) && declaredLength > MAX_ARTICLE_BYTES) {
        await response.body?.cancel();
        return { ok: false, code: 'TOO_LARGE' };
      }

      const bytes = await readLimited(response, MAX_ARTICLE_BYTES);
      if (!bytes) {
        return { ok: false, code: 'TOO_LARGE' };
      }

      const html = new TextDecoder('utf-8').decode(bytes);
      const article = extractArticle(html, current.toString());
      if (!article) {
        return { ok: false, code: 'EXTRACT_FAILED' };
      }

      return { ok: true, article, finalUrl: current.toString() };
    } catch {
      return { ok: false, code: 'FETCH_FAILED' };
    } finally {
      await agent.close();
    }
  }

  return { ok: false, code: 'FETCH_FAILED' };
}

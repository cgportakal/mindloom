import { lookup } from 'node:dns/promises';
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

const REDIRECT_CODES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 4;

async function assertPublicHost(url: URL): Promise<boolean> {
  const host = url.hostname.replace(/^\[|\]$/g, '');

  if (host.includes(':') || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    return !isBlockedIpAddress(host);
  }

  try {
    const addresses = await lookup(host, { all: true });
    return addresses.length > 0 && addresses.every((entry) => !isBlockedIpAddress(entry.address));
  } catch {
    return false;
  }
}

async function readLimited(response: Response, limit: number): Promise<Uint8Array | null> {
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
  let current = rawUrl;

  for (let hop = 0; hop < MAX_REDIRECTS; hop += 1) {
    if (!(await assertPublicHost(current))) {
      return { ok: false, code: 'BLOCKED_HOST' };
    }

    let response: Response;
    try {
      response = await fetch(current, {
        redirect: 'manual',
        signal: AbortSignal.timeout(ARTICLE_FETCH_TIMEOUT_MS),
        headers: {
          accept: 'text/html,application/xhtml+xml',
          'user-agent': 'MindLoomReader/1.0 (+https://mindloom.app)',
        },
      });
    } catch {
      return { ok: false, code: 'FETCH_FAILED' };
    }

    if (REDIRECT_CODES.has(response.status)) {
      const location = response.headers.get('location');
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
      return { ok: false, code: 'FETCH_FAILED' };
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
      return { ok: false, code: 'NOT_HTML' };
    }

    const declaredLength = Number(response.headers.get('content-length') ?? '0');
    if (Number.isFinite(declaredLength) && declaredLength > MAX_ARTICLE_BYTES) {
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
  }

  return { ok: false, code: 'FETCH_FAILED' };
}

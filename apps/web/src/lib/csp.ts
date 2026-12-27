import { SENTRY_INGEST_ORIGIN } from './sentry-config';

const COVER_IMAGE_ORIGINS = [
  'https://image.tmdb.org',
  'https://books.google.com',
  'https://books.googleusercontent.com',
  'https://covers.openlibrary.org',
];

const EMBED_FRAME_ORIGINS = [
  'https://www.youtube-nocookie.com',
  'https://youtube-nocookie.com',
  'https://www.youtube.com',
  'https://youtube.com',
  'https://open.spotify.com',
];

export interface CspOptions {
  nonce: string;
  supabaseUrl?: string;
  isDev?: boolean;
}

function safeHttpOrigin(rawUrl: string | undefined): string | null {
  if (!rawUrl) {
    return null;
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Fall through: invalid/unset Supabase URL keeps only same-origin access.
  }

  return null;
}

export function createCspNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString('base64');
}

export function buildContentSecurityPolicy({
  nonce,
  supabaseUrl,
  isDev = false,
}: CspOptions): string {
  const supabaseOrigin = safeHttpOrigin(supabaseUrl);
  const connectSources = [
    "'self'",
    SENTRY_INGEST_ORIGIN,
    supabaseOrigin,
    isDev ? 'ws:' : null,
  ]
    .filter(Boolean)
    .join(' ');
  const imageSources = ["'self'", 'data:', 'blob:', supabaseOrigin, ...COVER_IMAGE_ORIGINS]
    .filter(Boolean)
    .join(' ');
  const mediaSources = ["'self'", 'https:', 'blob:', supabaseOrigin].filter(Boolean).join(' ');
  const frameSources = [supabaseOrigin, ...EMBED_FRAME_ORIGINS].filter(Boolean).join(' ');

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imageSources}`,
    `media-src ${mediaSources}`,
    "font-src 'self' data:",
    `connect-src ${connectSources}`,
    `frame-src ${frameSources}`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ];

  return directives.join('; ');
}

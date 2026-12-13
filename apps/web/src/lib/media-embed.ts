export type MediaLinkProvider = 'youtube' | 'spotify' | 'audio';

export interface MediaLinkInfo {
  provider: MediaLinkProvider;
  subtype: 'video' | 'music' | 'podcast';
  externalId: string;
  embedUrl: string | null;
  streamUrl: string | null;
  title: string;
}

export type MediaLinkError = 'INVALID_URL' | 'UNSUPPORTED';

export type MediaLinkActionErrorCode =
  | MediaLinkError
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'INSERT_FAILED';

export type MediaLinkActionState =
  | { status: 'idle' }
  | { status: 'success'; nodeId: string }
  | { status: 'error'; code: MediaLinkActionErrorCode };

export type MediaLinkResult =
  | { ok: true; value: MediaLinkInfo }
  | { ok: false; code: MediaLinkError };

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
]);

const SPOTIFY_HOST = 'open.spotify.com';
const SPOTIFY_TYPES = new Set(['track', 'album', 'playlist', 'artist', 'episode', 'show']);
const AUDIO_EXTENSIONS = /\.(mp3|m4a|aac|ogg|oga|wav|flac)$/i;
const ID_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;

function youtubeId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');

  if (host === 'youtu.be') {
    return url.pathname.split('/').filter(Boolean)[0] ?? null;
  }

  const v = url.searchParams.get('v');
  if (v) {
    return v;
  }

  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length >= 2 && ['shorts', 'embed', 'live'].includes(parts[0])) {
    return parts[1];
  }

  return null;
}

export function parseMediaLink(raw: unknown): MediaLinkResult {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { ok: false, code: 'INVALID_URL' };
  }

  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, code: 'INVALID_URL' };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, code: 'INVALID_URL' };
  }

  if (url.username || url.password) {
    return { ok: false, code: 'INVALID_URL' };
  }

  const host = url.hostname.toLowerCase().replace(/\.$/, '');

  if (YOUTUBE_HOSTS.has(host)) {
    const id = youtubeId(url);
    if (!id || !ID_PATTERN.test(id)) {
      return { ok: false, code: 'INVALID_URL' };
    }

    return {
      ok: true,
      value: {
        provider: 'youtube',
        subtype: 'video',
        externalId: id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        streamUrl: null,
        title: `YouTube · ${id}`,
      },
    };
  }

  if (host === SPOTIFY_HOST) {
    const parts = url.pathname.split('/').filter(Boolean);
    const embedIndex = parts[0] === 'embed' ? 1 : 0;
    const type = parts[embedIndex];
    const id = parts[embedIndex + 1];

    if (!type || !SPOTIFY_TYPES.has(type) || !id || !ID_PATTERN.test(id)) {
      return { ok: false, code: 'INVALID_URL' };
    }

    const subtype = type === 'episode' || type === 'show' ? 'podcast' : 'music';

    return {
      ok: true,
      value: {
        provider: 'spotify',
        subtype,
        externalId: id,
        embedUrl: `https://open.spotify.com/embed/${type}/${id}`,
        streamUrl: null,
        title: `Spotify · ${type} · ${id}`,
      },
    };
  }

  if (AUDIO_EXTENSIONS.test(url.pathname)) {
    const fileName = url.pathname.split('/').filter(Boolean).at(-1) ?? 'podcast';

    return {
      ok: true,
      value: {
        provider: 'audio',
        subtype: 'podcast',
        externalId: url.toString(),
        embedUrl: null,
        streamUrl: url.toString(),
        title: decodeURIComponent(fileName),
      },
    };
  }

  return { ok: false, code: 'UNSUPPORTED' };
}

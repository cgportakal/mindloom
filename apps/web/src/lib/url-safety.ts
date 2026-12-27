export const ALLOWED_EMBED_HOSTS = new Set([
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
  'www.youtube.com',
  'youtube.com',
  'open.spotify.com',
]);

export function isSafeHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return false;
  }

  try {
    const url = new URL(trimmed);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.username.length === 0 &&
      url.password.length === 0
    );
  } catch {
    return false;
  }
}

/** Only explicit third-party embed hosts may be rendered inside iframes. */
export function isSafeEmbedUrl(value: unknown): value is string {
  if (!isSafeHttpUrl(value)) {
    return false;
  }

  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:') {
      return false;
    }
    const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
    return ALLOWED_EMBED_HOSTS.has(hostname);
  } catch {
    return false;
  }
}

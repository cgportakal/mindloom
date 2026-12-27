import { getMessages, isLocale, type Locale } from '@mindloom/shared';
import { isUuid } from './ideas';

const IDEA_DETAIL_PATH_PATTERN = /^\/ideas\/([^/]+)(?:\/.*)?$/;

export function isMalformedIdeaPath(pathname: string): boolean {
  const match = IDEA_DETAIL_PATH_PATTERN.exec(pathname);
  if (!match) {
    return false;
  }

  let segment: string;
  try {
    segment = decodeURIComponent(match[1]);
  } catch {
    return true;
  }

  return !isUuid(segment);
}

export function resolveLocaleFromCookie(rawLocale: string | undefined): Locale {
  return isLocale(rawLocale) ? rawLocale : 'tr';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildNotFoundHtml(locale: Locale): string {
  const messages = getMessages(locale);
  const title = escapeHtml(messages.notFoundTitle);
  const body = escapeHtml(messages.notFoundBody);
  const back = escapeHtml(messages.backToWorkshop);

  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
</head>
<body style="margin:0;min-height:100vh;background:radial-gradient(circle at 20% 0%, #1a2450 0%, #0b1020 45%);color:#e8ecff;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<main style="max-width:960px;margin:0 auto;padding:48px 24px;">
<div style="max-width:720px;margin:0 auto;text-align:center;background:rgba(18,26,46,0.92);border:1px solid #273354;border-radius:20px;padding:32px;box-shadow:0 24px 80px rgba(0,0,0,0.35);">
<h1 style="font-size:clamp(2rem, 6vw, 3rem);letter-spacing:-0.05em;margin:0 0 12px;">${title}</h1>
<p style="color:#aab4d4;font-size:1.125rem;margin:0 0 32px;">${body}</p>
<a href="/" style="display:inline-block;border-radius:12px;padding:13px 20px;background:#7c5cff;color:#ffffff;font-weight:650;text-decoration:none;">${back}</a>
</div>
</main>
</body>
</html>`;
}

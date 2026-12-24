/**
 * Sentry project configuration for the web app.
 *
 * A Sentry DSN is a public client key (not an auth token). The server and edge
 * runtimes may override it with SENTRY_DSN; source map uploads use
 * SENTRY_AUTH_TOKEN or an ignored .env.sentry-build-plugin file, never the repo.
 */
export const SENTRY_DSN =
  'https://16755032a10d46c933ce9e584068bcff@o4512657817796608.ingest.de.sentry.io/4512657855152208';

export const SENTRY_INGEST_ORIGIN = 'https://o4512657817796608.ingest.de.sentry.io';
export const SENTRY_ORG = 'skymen-iu';
export const SENTRY_PROJECT = 'mindloom';

export function resolveSentryTracesSampleRate(
  env: Record<string, string | undefined> = process.env,
): number {
  const raw = env.SENTRY_TRACES_SAMPLE_RATE?.trim();
  if (raw) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
      return parsed;
    }
  }
  return env.NODE_ENV === 'production' ? 0.1 : 1;
}

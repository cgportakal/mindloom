import * as Sentry from '@sentry/nextjs';
import { SENTRY_DSN, resolveSentryTracesSampleRate } from './lib/sentry-config';
import { scrubSentryEvent } from './lib/sentry-scrub';

Sentry.init({
  dsn: process.env.SENTRY_DSN?.trim() || SENTRY_DSN,
  environment:
    process.env.SENTRY_ENVIRONMENT?.trim() ||
    process.env.VERCEL_ENV ||
    process.env.NODE_ENV ||
    'production',
  tracesSampleRate: resolveSentryTracesSampleRate(process.env),
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    mcp: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    stackFrameVariables: false,
    frameContextLines: 0,
  },
  beforeSend(event) {
    return scrubSentryEvent(event);
  },
});

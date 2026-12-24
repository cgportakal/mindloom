import * as Sentry from '@sentry/nextjs';
import { SENTRY_DSN, resolveSentryTracesSampleRate } from './lib/sentry-config';
import { scrubSentryEvent } from './lib/sentry-scrub';

Sentry.init({
  dsn: SENTRY_DSN,
  environment: process.env.NODE_ENV || 'production',
  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],
  tracesSampleRate: resolveSentryTracesSampleRate(process.env),
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,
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

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

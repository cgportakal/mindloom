import * as Sentry from '@sentry/nextjs';
import { reportServerError } from './lib/observability';

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./sentry.edge.config');
  }
}

export async function onRequestError(
  error: unknown,
  request: Readonly<{
    path: string;
    method: string;
    headers: NodeJS.Dict<string | string[]>;
  }>,
  context: Readonly<{
    routerKind: 'Pages Router' | 'App Router';
    routePath: string;
    routeType: 'render' | 'route' | 'action' | 'proxy';
    renderSource?: 'react-server-components' | 'react-server-components-payload' | 'server-rendering';
  }>,
): Promise<void> {
  Sentry.captureRequestError(
    error,
    {
      path: request.path,
      method: request.method,
      headers: request.headers,
    },
    context,
  );
  await reportServerError(error, {
    source: 'next_request',
    route: context.routePath || request.path,
    method: request.method,
    routeType: context.routeType,
    routerKind: context.routerKind,
    renderSource: context.renderSource,
  });
}

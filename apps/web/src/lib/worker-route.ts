import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from './supabase/server';
import { authorizeWorkerRequest, WORKER_SECRET_HEADER } from './worker-auth';

export function createWorkerRoute<T extends object>(
  run: () => Promise<T>,
): (request: NextRequest) => Promise<NextResponse> {
  return async function workerPost(request: NextRequest): Promise<NextResponse> {
    const hostname = request.nextUrl.hostname;
    const loopbackDevelopment =
      process.env.NODE_ENV === 'development' &&
      (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1');
    const auth = await authorizeWorkerRequest({
      headerValue: request.headers.get(WORKER_SECRET_HEADER),
      secret: process.env.AI_WORKER_SECRET,
      nodeEnv: process.env.NODE_ENV,
      allowUserFallback: loopbackDevelopment,
      getUser: async () => {
        const supabase = await createSupabaseServerClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        return Boolean(user);
      },
    });

    if (auth.status === 'secret_required') {
      return NextResponse.json({ error: 'WORKER_SECRET_REQUIRED' }, { status: 503 });
    }
    if (auth.status === 'unauthorized') {
      return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }

    try {
      const result = await run();
      return NextResponse.json({ status: 'ok', ...result });
    } catch {
      return NextResponse.json({ error: 'WORKER_FAILED' }, { status: 500 });
    }
  };
}

import { NextResponse, type NextRequest } from 'next/server';
import { processMediaProcessingBatch } from '../../../../lib/media-processing-worker';
import { createSupabaseServerClient } from '../../../../lib/supabase/server';

export const dynamic = 'force-dynamic';

async function isAuthorized(request: NextRequest): Promise<boolean> {
  const secret = process.env.AI_WORKER_SECRET?.trim();
  const header = request.headers.get('x-mindloom-worker-secret')?.trim();

  if (secret && header && header === secret) {
    return true;
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return Boolean(user);
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }

  try {
    const result = await processMediaProcessingBatch();
    return NextResponse.json({ status: 'ok', ...result });
  } catch {
    return NextResponse.json({ error: 'WORKER_FAILED' }, { status: 500 });
  }
}

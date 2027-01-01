import { createHash, timingSafeEqual } from 'node:crypto';

export const WORKER_SECRET_HEADER = 'x-mindloom-worker-secret';

export type WorkerAuthResult =
  | { status: 'authorized' }
  | { status: 'unauthorized' }
  | { status: 'secret_required' };

function hashSecret(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

export function isWorkerSecretValid(
  headerValue: string | null | undefined,
  expectedSecret: string | null | undefined,
): boolean {
  const header = (headerValue ?? '').trim();
  const expected = (expectedSecret ?? '').trim();
  if (!header || !expected) {
    return false;
  }

  return timingSafeEqual(hashSecret(header), hashSecret(expected));
}

export interface WorkerAuthInput {
  headerValue: string | null | undefined;
  secret: string | null | undefined;
  nodeEnv: string | undefined;
  allowUserFallback?: boolean;
  getUser?: () => Promise<boolean>;
}

export async function authorizeWorkerRequest(input: WorkerAuthInput): Promise<WorkerAuthResult> {
  const secret = (input.secret ?? '').trim();
  const production = input.nodeEnv === 'production';

  if (secret) {
    return isWorkerSecretValid(input.headerValue, secret)
      ? { status: 'authorized' }
      : { status: 'unauthorized' };
  }

  if (production) {
    return { status: 'secret_required' };
  }

  if (!input.allowUserFallback || !input.getUser) {
    return { status: 'unauthorized' };
  }

  try {
    return (await input.getUser()) ? { status: 'authorized' } : { status: 'unauthorized' };
  } catch {
    return { status: 'unauthorized' };
  }
}

export interface SignedUrlTarget {
  bucketId: string;
  storagePath: string;
}

export interface SignedUrlItem {
  path?: string | null;
  signedUrl?: string | null;
  error?: unknown;
}

export type SignStoragePaths = (
  bucketId: string,
  paths: string[],
) => Promise<SignedUrlItem[]>;

export const SIGNED_URL_BATCH_SIZE = 100;
export const SIGNED_URL_CONCURRENCY = 4;

export function signedUrlKey(bucketId: string, storagePath: string): string {
  return `${bucketId}\u0000${storagePath}`;
}

interface SignTask {
  bucketId: string;
  paths: string[];
}

/**
 * Signs storage paths in batches per bucket. Calls are bounded by a small
 * worker pool so large attachment lists do not fan out into N sequential or
 * unbounded concurrent requests.
 */
export async function resolveSignedUrls(
  targets: SignedUrlTarget[],
  signPaths: SignStoragePaths,
  options: { batchSize?: number; concurrency?: number } = {},
): Promise<Map<string, string | null>> {
  const batchSize = Math.max(1, options.batchSize ?? SIGNED_URL_BATCH_SIZE);
  const concurrency = Math.max(1, options.concurrency ?? SIGNED_URL_CONCURRENCY);
  const pathsByBucket = new Map<string, Set<string>>();

  for (const target of targets) {
    if (!target.bucketId || !target.storagePath) {
      continue;
    }
    const bucketPaths = pathsByBucket.get(target.bucketId) ?? new Set<string>();
    bucketPaths.add(target.storagePath);
    pathsByBucket.set(target.bucketId, bucketPaths);
  }

  const tasks: SignTask[] = [];
  for (const [bucketId, pathSet] of pathsByBucket) {
    const paths = [...pathSet];
    for (let start = 0; start < paths.length; start += batchSize) {
      tasks.push({ bucketId, paths: paths.slice(start, start + batchSize) });
    }
  }

  const result = new Map<string, string | null>();
  let cursor = 0;

  async function worker(): Promise<void> {
    while (cursor < tasks.length) {
      const task = tasks[cursor];
      cursor += 1;
      if (!task) {
        return;
      }
      let items: SignedUrlItem[];
      try {
        items = await signPaths(task.bucketId, task.paths);
      } catch {
        items = [];
      }
      for (const item of items) {
        if (item?.path && typeof item.signedUrl === 'string' && item.signedUrl) {
          result.set(signedUrlKey(task.bucketId, item.path), item.signedUrl);
        }
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker()),
  );

  return result;
}

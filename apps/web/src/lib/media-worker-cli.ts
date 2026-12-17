import type { MediaProcessingBatchResult } from './media-processing-worker';

export interface MediaWorkerCliDeps {
  processBatch: () => Promise<MediaProcessingBatchResult>;
  log: (line: string) => void;
  error: (line: string) => void;
  now?: () => Date;
}

/**
 * Sunucu/runner uzerinde media_processing kuyrugunu tek tur bosaltir.
 * Islenen dosya bazli hatalarda veya kuyruk okuma hatasinda sureci basarisiz
 * isaretler; boylece GitHub Actions bildirimi gorunur kalir.
 */
export async function runMediaWorkerOnce(deps: MediaWorkerCliDeps): Promise<boolean> {
  try {
    const result = await deps.processBatch();
    const at = (deps.now ?? (() => new Date()))().toISOString();
    deps.log(JSON.stringify({ event: 'media_worker_once', at, ...result }));

    if (result.failed > 0 || result.retried > 0) {
      deps.error(
        `[media-worker-once] batch_has_failures failed=${result.failed} retried=${result.retried}`,
      );
      return false;
    }

    return true;
  } catch (error) {
    deps.error(
      `[media-worker-once] failed: ${error instanceof Error ? error.message : 'unknown'}`,
    );
    return false;
  }
}

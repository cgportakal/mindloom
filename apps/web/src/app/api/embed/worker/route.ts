import { createWorkerRoute } from '../../../../lib/worker-route';
import { processEmbeddingBatch } from '../../../../lib/embedding-worker';

export const dynamic = 'force-dynamic';

export const POST = createWorkerRoute(processEmbeddingBatch);

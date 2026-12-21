import { createWorkerRoute } from '../../../../lib/worker-route';
import { processMediaProcessingBatch } from '../../../../lib/media-processing-worker';

export const dynamic = 'force-dynamic';

export const POST = createWorkerRoute(processMediaProcessingBatch);

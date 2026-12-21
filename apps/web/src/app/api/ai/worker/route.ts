import { createWorkerRoute } from '../../../../lib/worker-route';
import { processAiEnrichmentBatch } from '../../../../lib/ai-enrichment-worker';

export const dynamic = 'force-dynamic';

export const POST = createWorkerRoute(processAiEnrichmentBatch);

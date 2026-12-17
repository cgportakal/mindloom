import { runMediaWorkerOnce } from '../lib/media-worker-cli';
import { processMediaProcessingBatch } from '../lib/media-processing-worker';

async function main(): Promise<void> {
  const ok = await runMediaWorkerOnce({
    processBatch: () => processMediaProcessingBatch(),
    log: (line) => console.log(line),
    error: (line) => console.error(line),
  });

  if (!ok) {
    process.exitCode = 1;
  }
}

void main();

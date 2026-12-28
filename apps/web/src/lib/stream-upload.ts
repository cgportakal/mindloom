export const DEFAULT_UPLOAD_TIMEOUT_MS = 60_000;

export class UploadTooLargeError extends Error {
  readonly code = 'UPLOAD_TOO_LARGE';

  constructor() {
    super('UPLOAD_TOO_LARGE');
    this.name = 'UploadTooLargeError';
  }
}

export class UploadTimeoutError extends Error {
  readonly code = 'UPLOAD_TIMEOUT';

  constructor() {
    super('UPLOAD_TIMEOUT');
    this.name = 'UploadTimeoutError';
  }
}

export interface UploadStreamState {
  bytes: number;
  exceeded: boolean;
  timedOut: boolean;
}

export interface MeteredUploadStream {
  stream: ReadableStream<Uint8Array>;
  state: UploadStreamState;
}

export function parseContentLength(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/**
 * Wraps an incoming request stream so the server can forward it to storage
 * without buffering the whole body, while enforcing an actual byte limit and
 * an inactivity/overall deadline. Calling code reads `state` after completion
 * or failure to map the error to a stable API code.
 */
export function createMeteredUploadStream(
  source: ReadableStream<Uint8Array>,
  options: { maxBytes: number; timeoutMs?: number },
): MeteredUploadStream {
  const state: UploadStreamState = { bytes: 0, exceeded: false, timedOut: false };
  const reader = source.getReader();
  const timeoutMs = options.timeoutMs ?? DEFAULT_UPLOAD_TIMEOUT_MS;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let finished = false;

  function clearTimer(): void {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      if (timeoutMs <= 0) {
        return;
      }
      timer = setTimeout(() => {
        if (finished) {
          return;
        }
        finished = true;
        state.timedOut = true;
        clearTimer();
        controller.error(new UploadTimeoutError());
        void reader.cancel('UPLOAD_TIMEOUT').catch(() => undefined);
      }, timeoutMs);
    },
    async pull(controller) {
      if (finished) {
        return;
      }
      try {
        const { done, value } = await reader.read();
        if (finished) {
          return;
        }
        if (done) {
          finished = true;
          clearTimer();
          controller.close();
          return;
        }
        if (!value || value.byteLength === 0) {
          return;
        }
        state.bytes += value.byteLength;
        if (state.bytes > options.maxBytes) {
          finished = true;
          state.exceeded = true;
          clearTimer();
          controller.error(new UploadTooLargeError());
          await reader.cancel('UPLOAD_TOO_LARGE').catch(() => undefined);
          return;
        }
        controller.enqueue(value);
      } catch (error) {
        if (finished) {
          return;
        }
        finished = true;
        clearTimer();
        controller.error(
          error instanceof Error ? error : new Error('UPLOAD_STREAM_FAILED'),
        );
      }
    },
    async cancel(reason) {
      if (finished) {
        return;
      }
      finished = true;
      clearTimer();
      await reader.cancel(reason).catch(() => undefined);
    },
  });

  return { stream, state };
}

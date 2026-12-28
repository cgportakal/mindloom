import { describe, expect, it } from 'vitest';
import {
  UploadTimeoutError,
  UploadTooLargeError,
  createMeteredUploadStream,
  parseContentLength,
} from './stream-upload';

async function readAll(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

function sourceFromChunks(chunks: Uint8Array[]): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(chunk);
      }
      controller.close();
    },
  });
}

describe('createMeteredUploadStream', () => {
  it('forwards bytes unchanged and counts actual streamed size', async () => {
    const input = new TextEncoder().encode('hello stream');
    const metered = createMeteredUploadStream(sourceFromChunks([input.slice(0, 4), input.slice(4)]), {
      maxBytes: 100,
      timeoutMs: 1000,
    });

    const output = await readAll(metered.stream);

    expect(new TextDecoder().decode(output)).toBe('hello stream');
    expect(metered.state).toEqual({ bytes: 12, exceeded: false, timedOut: false });
  });

  it('stops a body that exceeds the byte limit even without Content-Length', async () => {
    const metered = createMeteredUploadStream(sourceFromChunks([new Uint8Array(4), new Uint8Array(4)]), {
      maxBytes: 5,
      timeoutMs: 1000,
    });

    await expect(readAll(metered.stream)).rejects.toBeInstanceOf(UploadTooLargeError);
    expect(metered.state.exceeded).toBe(true);
    expect(metered.state.bytes).toBe(8);
  });

  it('aborts a stalled upload at the timeout boundary', async () => {
    const stalled = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([1, 2, 3]));
      },
    });
    const metered = createMeteredUploadStream(stalled, { maxBytes: 100, timeoutMs: 15 });

    await expect(readAll(metered.stream)).rejects.toBeInstanceOf(UploadTimeoutError);
    expect(metered.state.timedOut).toBe(true);
  });
});

describe('parseContentLength', () => {
  it('accepts only non-negative safe integers', () => {
    expect(parseContentLength('1024')).toBe(1024);
    expect(parseContentLength(' 12 ')).toBe(12);
    expect(parseContentLength(null)).toBeNull();
    expect(parseContentLength('')).toBeNull();
    expect(parseContentLength('-1')).toBeNull();
    expect(parseContentLength('12abc')).toBeNull();
    expect(parseContentLength('999999999999999999999')).toBeNull();
  });
});

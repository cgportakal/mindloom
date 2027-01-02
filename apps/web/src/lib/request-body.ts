export type TextBodyResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'too_large' | 'read_failed' };

export type JsonBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; reason: 'invalid_json' | 'too_large' };

function concatChunks(chunks: Uint8Array[], total: number): Uint8Array {
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

export async function readTextBodyWithLimit(
  request: Request,
  maxBytes: number,
): Promise<TextBodyResult> {
  const declared = request.headers.get('content-length');
  if (declared) {
    const parsed = Number.parseInt(declared, 10);
    if (Number.isFinite(parsed) && parsed > maxBytes) {
      return { ok: false, reason: 'too_large' };
    }
  }

  if (!request.body) {
    return { ok: false, reason: 'read_failed' };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (!value) {
        continue;
      }
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: 'too_large' };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: 'read_failed' };
  }

  try {
    return { ok: true, text: new TextDecoder().decode(concatChunks(chunks, total)) };
  } catch {
    return { ok: false, reason: 'read_failed' };
  }
}

export async function readJsonBodyWithLimit(
  request: Request,
  maxBytes: number,
): Promise<JsonBodyResult> {
  const result = await readTextBodyWithLimit(request, maxBytes);
  if (!result.ok) {
    return {
      ok: false,
      reason: result.reason === 'too_large' ? 'too_large' : 'invalid_json',
    };
  }

  try {
    return { ok: true, value: JSON.parse(result.text) as unknown };
  } catch {
    return { ok: false, reason: 'invalid_json' };
  }
}

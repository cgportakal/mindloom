import { describe, expect, it } from 'vitest';
import { readJsonBodyWithLimit } from './request-body';

describe('readJsonBodyWithLimit', () => {
  it('parses JSON within the byte limit', async () => {
    const result = await readJsonBodyWithLimit(
      new Request('https://app.example/api', {
        method: 'POST',
        body: JSON.stringify({ text: 'merhaba' }),
      }),
      1024,
    );
    expect(result).toEqual({ ok: true, value: { text: 'merhaba' } });
  });

  it('rejects oversized content-length and streamed bodies', async () => {
    const declared = await readJsonBodyWithLimit(
      new Request('https://app.example/api', {
        method: 'POST',
        headers: { 'content-length': '2048' },
        body: '{}',
      }),
      1024,
    );
    expect(declared).toEqual({ ok: false, reason: 'too_large' });

    const streamed = await readJsonBodyWithLimit(
      new Request('https://app.example/api', {
        method: 'POST',
        body: JSON.stringify({ text: 'x'.repeat(2000) }),
      }),
      1024,
    );
    expect(streamed).toEqual({ ok: false, reason: 'too_large' });
  });

  it('returns invalid_json for malformed or empty bodies', async () => {
    expect(
      await readJsonBodyWithLimit(
        new Request('https://app.example/api', { method: 'POST', body: '{' }),
        1024,
      ),
    ).toEqual({ ok: false, reason: 'invalid_json' });
    expect(
      await readJsonBodyWithLimit(new Request('https://app.example/api', { method: 'POST' }), 1024),
    ).toEqual({ ok: false, reason: 'invalid_json' });
  });
});

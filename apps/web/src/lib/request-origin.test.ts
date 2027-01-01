import { describe, expect, it } from 'vitest';
import { isSameOriginRequest } from './request-origin';

describe('isSameOriginRequest', () => {
  it('accepts same-origin and originless requests', () => {
    expect(
      isSameOriginRequest(
        new Request('https://app.example/api/capture', {
          method: 'POST',
          headers: { origin: 'https://app.example', host: 'app.example' },
        }),
      ),
    ).toBe(true);
    expect(isSameOriginRequest(new Request('https://app.example/api/capture'))).toBe(true);
  });

  it('rejects cross-origin and malformed origins', () => {
    expect(
      isSameOriginRequest(
        new Request('https://app.example/api/capture', {
          method: 'POST',
          headers: { origin: 'https://evil.example', host: 'app.example' },
        }),
      ),
    ).toBe(false);
    expect(
      isSameOriginRequest(
        new Request('https://app.example/api/capture', {
          method: 'POST',
          headers: { origin: 'not-a-url', host: 'app.example' },
        }),
      ),
    ).toBe(false);
  });
});

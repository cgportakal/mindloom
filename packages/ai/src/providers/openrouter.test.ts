import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiProviderError } from './provider-error';
import { createOpenRouterProvider } from './openrouter';

const validEnrichment = {
  title: 'Kafe fikri',
  summary: 'Kadıköy’de küçük bir kafe açma fikri.',
  nodeType: 'business_idea',
  tags: ['kafe'],
  questions: ['Bütçen nedir?'],
};

const input = {
  text: 'Kadıköy’de kafe açmak istiyorum',
  locale: 'tr' as const,
  privacy: { allowAiProcessing: true, isVault: false },
  existingTitle: 'Kafe',
};

function jsonResponse(payload: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => payload,
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('createOpenRouterProvider', () => {
  it('requires an API key', () => {
    expect(() => createOpenRouterProvider({ apiKey: '   ' })).toThrow(
      'OPENROUTER_API_KEY_MISSING',
    );
  });

  it('sends a structured request and parses the response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        choices: [{ message: { content: JSON.stringify(validEnrichment) } }],
        usage: { prompt_tokens: 120, completion_tokens: 80 },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const provider = createOpenRouterProvider({
      apiKey: 'test-key',
      model: 'google/gemini-2.5-flash',
      appName: 'MindLoom',
    });
    const result = await provider.complete(input);

    expect(result.raw).toEqual(validEnrichment);
    expect(result.usage).toEqual({ promptTokens: 120, completionTokens: 80 });

    const call = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(call[0]).toBe('https://openrouter.ai/api/v1/chat/completions');
    const body = JSON.parse(String(call[1].body)) as {
      model: string;
      response_format: { type: string };
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe('google/gemini-2.5-flash');
    expect(body.response_format.type).toBe('json_object');
    expect(body.messages[1]?.content).toContain('Kadıköy');
  });

  it('maps HTTP failures to a typed provider error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, false, 429)));
    const provider = createOpenRouterProvider({ apiKey: 'test-key' });

    await expect(provider.complete(input)).rejects.toBeInstanceOf(AiProviderError);
  });

  it('rejects invalid JSON content', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          choices: [{ message: { content: 'not-json' } }],
          usage: { prompt_tokens: 1, completion_tokens: 1 },
        }),
      ),
    );
    const provider = createOpenRouterProvider({ apiKey: 'test-key' });

    await expect(provider.complete(input)).rejects.toMatchObject({
      code: 'OPENROUTER_INVALID_JSON',
    });
  });

  it('marks BYOK billing when requested', () => {
    const provider = createOpenRouterProvider({ apiKey: 'test-key', billingSource: 'user_byok' });
    expect(provider.billingSource).toBe('user_byok');
  });
});

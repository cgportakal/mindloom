import { describe, expect, it, vi } from 'vitest';
import {
  GOOGLE_AI_BASE_URL,
  bytesToBase64,
  createGoogleEmbeddingProvider,
  createGoogleEnrichmentProvider,
  createGoogleMediaProvider,
} from './google';

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function candidate(text: string, usage?: { prompt: number; candidates: number }): unknown {
  return {
    candidates: [{ content: { parts: [{ text }] } }],
    ...(usage
      ? {
          usageMetadata: {
            promptTokenCount: usage.prompt,
            candidatesTokenCount: usage.candidates,
          },
        }
      : {}),
  };
}

function mockFetch(response: Response) {
  const fetchImpl = vi.fn(async () => response) as unknown as typeof fetch;
  return fetchImpl;
}

describe('bytesToBase64', () => {
  it('matches known base64 output', () => {
    const bytes = new TextEncoder().encode('hello').buffer as ArrayBuffer;
    expect(bytesToBase64(bytes)).toBe('aGVsbG8=');

    const small = new Uint8Array([0x4d, 0x61]).buffer as ArrayBuffer;
    expect(bytesToBase64(small)).toBe('TWE=');
  });
});

describe('createGoogleEnrichmentProvider structured prompts', () => {
  it('sends custom system and user prompts and parses JSON', async () => {
    const socratic = {
      completenessScore: 10,
      missingDimensions: ['problem'],
      focusDimension: 'problem',
      nextQuestion: 'Sorun nedir?',
      suggestions: ['A', 'B', 'C'],
      isComplete: false,
    };
    const fetchImpl = mockFetch(jsonResponse(candidate(JSON.stringify(socratic), { prompt: 80, candidates: 30 })));
    const provider = createGoogleEnrichmentProvider({ apiKey: 'test-key', fetchImpl });

    const result = await provider.completeStructured?.({
      system: 'CUSTOM SYSTEM',
      user: 'CUSTOM USER',
      locale: 'tr',
    });

    expect(result?.raw).toEqual(socratic);
    expect(result?.usage).toEqual({ promptTokens: 80, completionTokens: 30 });
    const call = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    const body = JSON.parse(String((call[1] as RequestInit).body)) as {
      systemInstruction: { parts: Array<{ text: string }> };
      contents: Array<{ parts: Array<{ text: string }> }>;
    };
    expect(body.systemInstruction.parts[0].text).toBe('CUSTOM SYSTEM');
    expect(body.contents[0].parts[0].text).toBe('CUSTOM USER');
  });
});

describe('createGoogleEnrichmentProvider', () => {
  const enrichment = {
    title: 'Kadıköy kafe fikri',
    summary: 'Kadıköy’de küçük bir kafe açma fikri.',
    nodeType: 'business_idea',
    tags: ['kafe', 'kadıköy'],
    questions: ['Bütçen nedir?'],
  };

  it('posts a JSON-mode request and parses the candidate', async () => {
    const fetchImpl = mockFetch(
      jsonResponse(candidate(JSON.stringify(enrichment), { prompt: 120, candidates: 45 })),
    );
    const provider = createGoogleEnrichmentProvider({ apiKey: 'test-key', fetchImpl });

    const result = await provider.complete({
      text: 'Kadıköy’de kafe açmak istiyorum',
      locale: 'tr',
      privacy: { allowAiProcessing: true, isVault: false },
    });

    expect(result.raw).toEqual(enrichment);
    expect(result.usage).toEqual({ promptTokens: 120, completionTokens: 45 });

    const call = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    expect(String(call[0])).toBe(`${GOOGLE_AI_BASE_URL}/models/gemini-3.5-flash-lite:generateContent`);
    const body = JSON.parse(String((call[1] as RequestInit).body)) as {
      systemInstruction: { parts: Array<{ text: string }> };
      generationConfig: { responseMimeType: string };
    };
    expect(body.systemInstruction.parts[0].text).toContain('MindLoom');
    expect(body.generationConfig.responseMimeType).toBe('application/json');
  });

  it('surfaces HTTP and invalid JSON failures', async () => {
    const httpProvider = createGoogleEnrichmentProvider({
      apiKey: 'k',
      fetchImpl: mockFetch(new Response('denied', { status: 403 })),
    });
    await expect(
      httpProvider.complete({
        text: 'x',
        locale: 'tr',
        privacy: { allowAiProcessing: true, isVault: false },
      }),
    ).rejects.toThrow('GOOGLE_HTTP_ERROR');

    const badJsonProvider = createGoogleEnrichmentProvider({
      apiKey: 'k',
      fetchImpl: mockFetch(jsonResponse(candidate('not-json'))),
    });
    await expect(
      badJsonProvider.complete({
        text: 'x',
        locale: 'tr',
        privacy: { allowAiProcessing: true, isVault: false },
      }),
    ).rejects.toThrow('GOOGLE_INVALID_JSON');
  });
});

describe('createGoogleMediaProvider', () => {
  it('sends audio as inline base64 and returns transcript', async () => {
    const fetchImpl = mockFetch(jsonResponse(candidate('Merhaba dünya.')));
    const provider = createGoogleMediaProvider({ apiKey: 'k', fetchImpl });

    const result = await provider.transcribe({
      data: new TextEncoder().encode('abc').buffer as ArrayBuffer,
      mimeType: 'audio/mp4',
      locale: 'tr',
    });

    expect(result.text).toBe('Merhaba dünya.');
    expect(result.language).toBe('tr');

    const call = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    const body = JSON.parse(String((call[1] as RequestInit).body)) as {
      contents: Array<{ parts: Array<Record<string, unknown>> }>;
    };
    const inline = body.contents[0].parts[1].inlineData as { mimeType: string; data: string };
    expect(inline.mimeType).toBe('audio/mp4');
    expect(inline.data).toBe('YWJj');
  });

  it('uses an image prompt for OCR', async () => {
    const fetchImpl = mockFetch(jsonResponse(candidate('Fatura 120 TL')));
    const provider = createGoogleMediaProvider({ apiKey: 'k', fetchImpl });

    const result = await provider.ocr({
      data: new Uint8Array([1, 2, 3]).buffer as ArrayBuffer,
      mimeType: 'image/png',
      locale: 'tr',
    });

    expect(result.text).toBe('Fatura 120 TL');
    const call = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    const body = JSON.parse(String((call[1] as RequestInit).body)) as {
      contents: Array<{ parts: Array<{ text?: string }> }>;
    };
    expect(body.contents[0].parts[0].text).toContain('Extract every piece of visible text');
  });
});

describe('createGoogleEmbeddingProvider', () => {
  function vector(): number[] {
    return new Array<number>(1536).fill(0.01);
  }

  it('requests 1536 dimensions and returns vectors', async () => {
    const fetchImpl = mockFetch(jsonResponse({ embedding: { values: vector() } }));
    const provider = createGoogleEmbeddingProvider({ apiKey: 'k', fetchImpl });

    const [values] = await provider.embed(['bir fikir']);
    expect(values).toHaveLength(1536);

    const call = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    expect(String(call[0])).toBe(
      `${GOOGLE_AI_BASE_URL}/models/gemini-embedding-001:embedContent`,
    );
    const body = JSON.parse(String((call[1] as RequestInit).body)) as {
      outputDimensionality: number;
    };
    expect(body.outputDimensionality).toBe(1536);
  });

  it('rejects wrong dimensions and HTTP failures', async () => {
    const shortProvider = createGoogleEmbeddingProvider({
      apiKey: 'k',
      fetchImpl: mockFetch(jsonResponse({ embedding: { values: [1, 2, 3] } })),
    });
    await expect(shortProvider.embed(['x'])).rejects.toThrow('EMBEDDING_DIMENSION_MISMATCH');

    const httpProvider = createGoogleEmbeddingProvider({
      apiKey: 'k',
      fetchImpl: mockFetch(new Response('nope', { status: 429 })),
    });
    await expect(httpProvider.embed(['x'])).rejects.toThrow('EMBEDDING_HTTP_429');
  });

  it('rejects empty inputs', async () => {
    const provider = createGoogleEmbeddingProvider({
      apiKey: 'k',
      fetchImpl: mockFetch(jsonResponse({ embedding: { values: vector() } })),
    });

    await expect(provider.embed([])).rejects.toThrow('EMBEDDING_EMPTY_INPUT');
    await expect(provider.embed(['  '])).rejects.toThrow('EMBEDDING_EMPTY_INPUT');
  });
});

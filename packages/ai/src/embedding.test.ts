import { describe, expect, it, vi } from 'vitest';
import {
  EMBEDDING_DIMENSION,
  EmbeddingError,
  cosineSimilarity,
  toPgVector,
} from './embedding-types';
import { embedTextDeterministic, LocalEmbeddingProvider } from './providers/local-embedding';
import { createOpenAiEmbeddingProvider } from './providers/openai-embedding';

describe('embedTextDeterministic', () => {
  it('returns a deterministic unit-length vector', () => {
    const first = embedTextDeterministic('Kadıköy kafe fikri');
    const second = embedTextDeterministic('Kadıköy kafe fikri');

    expect(first).toEqual(second);
    expect(first).toHaveLength(EMBEDDING_DIMENSION);

    const norm = Math.sqrt(first.reduce((sum, value) => sum + value * value, 0));
    expect(norm).toBeCloseTo(1, 5);
  });

  it('scores shared vocabulary higher than unrelated text', () => {
    const base = embedTextDeterministic('kadıköy kafe açma fikri bütçe');
    const related = embedTextDeterministic('kadıköy kafe bütçe planı');
    const unrelated = embedTextDeterministic('bisiklet tamiri için yedek parça');

    expect(cosineSimilarity(base, related)).toBeGreaterThan(0.3);
    expect(cosineSimilarity(base, related)).toBeGreaterThan(
      cosineSimilarity(base, unrelated),
    );
  });

  it('handles tokenless text with a zero vector', () => {
    const vector = embedTextDeterministic('...');
    expect(vector.every((value) => value === 0)).toBe(true);
  });
});

describe('LocalEmbeddingProvider', () => {
  it('embeds each input and rejects empty input', async () => {
    const provider = new LocalEmbeddingProvider();
    const vectors = await provider.embed(['bir fikir', 'başka bir fikir']);

    expect(vectors).toHaveLength(2);
    expect(vectors[0]).toHaveLength(EMBEDDING_DIMENSION);

    await expect(provider.embed([])).rejects.toThrow('EMBEDDING_EMPTY_INPUT');
    await expect(provider.embed(['   '])).rejects.toThrow('EMBEDDING_EMPTY_INPUT');
  });
});

describe('toPgVector', () => {
  it('formats values for pgvector', () => {
    const values = new Array<number>(EMBEDDING_DIMENSION).fill(0);
    values[0] = 0.5;
    values[1] = -0.25;

    const text = toPgVector(values);
    expect(text.startsWith('[0.500000,-0.250000,')).toBe(true);
    expect(text.endsWith(']')).toBe(true);
  });

  it('rejects wrong dimensions and non-finite values', () => {
    expect(() => toPgVector([1, 2, 3])).toThrow('EMBEDDING_DIMENSION_MISMATCH');

    const values = new Array<number>(EMBEDDING_DIMENSION).fill(0);
    values[0] = Number.NaN;
    expect(() => toPgVector(values)).toThrow('EMBEDDING_VALUE_INVALID');
  });
});

describe('createOpenAiEmbeddingProvider', () => {
  function vector(): number[] {
    return new Array<number>(EMBEDDING_DIMENSION).fill(0.01);
  }

  it('posts inputs and returns vectors in index order', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(
        JSON.stringify({
          data: [
            { index: 1, embedding: vector() },
            { index: 0, embedding: vector() },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    ) as unknown as typeof fetch;

    const provider = createOpenAiEmbeddingProvider({
      apiKey: 'test-key',
      fetchImpl,
    });

    const result = await provider.embed(['bir', 'iki']);
    expect(result).toHaveLength(2);
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    const [, init] = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    const body = JSON.parse(String((init as RequestInit).body)) as {
      model: string;
      input: string[];
    };
    expect(body.input).toEqual(['bir', 'iki']);
    expect(body.model).toBe('text-embedding-3-small');
  });

  it('surfaces HTTP, dimension and network failures', async () => {
    const httpProvider = createOpenAiEmbeddingProvider({
      apiKey: 'k',
      fetchImpl: (async () => new Response('nope', { status: 429 })) as unknown as typeof fetch,
    });
    await expect(httpProvider.embed(['bir'])).rejects.toThrow('EMBEDDING_HTTP_429');

    const dimensionProvider = createOpenAiEmbeddingProvider({
      apiKey: 'k',
      fetchImpl: (async () =>
        new Response(JSON.stringify({ data: [{ index: 0, embedding: [1, 2] }] }), {
          status: 200,
        })) as unknown as typeof fetch,
    });
    await expect(dimensionProvider.embed(['bir'])).rejects.toThrow('EMBEDDING_DIMENSION_MISMATCH');

    const networkProvider = createOpenAiEmbeddingProvider({
      apiKey: 'k',
      fetchImpl: (async () => {
        throw new Error('offline');
      }) as unknown as typeof fetch,
    });
    await expect(networkProvider.embed(['bir'])).rejects.toThrow('EMBEDDING_NETWORK_FAILED');
  });

  it('rejects malformed payloads', async () => {
    const provider = createOpenAiEmbeddingProvider({
      apiKey: 'k',
      fetchImpl: (async () =>
        new Response(JSON.stringify({ data: [] }), { status: 200 })) as unknown as typeof fetch,
    });

    await expect(provider.embed(['bir'])).rejects.toThrow(EmbeddingError);
  });
});

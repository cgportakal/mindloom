import {
  EMBEDDING_DIMENSION,
  EmbeddingError,
  type EmbeddingProvider,
} from '../embedding-types';
import type { AiBillingSource } from '../provider-types';

export interface OpenAiEmbeddingOptions {
  apiKey: string;
  model?: string;
  billingSource?: AiBillingSource;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

interface OpenAiEmbeddingResponse {
  data?: Array<{ embedding?: unknown; index?: number }>;
}

const DEFAULT_MODEL = 'text-embedding-3-small';
const DEFAULT_BASE_URL = 'https://api.openai.com/v1';

/**
 * Gerçek anlamsal embedding sağlayıcısı. `EMBEDDING_PROVIDER=openai` ve
 * `OPENAI_API_KEY` tanımlıysa kullanılır; aksi halde yerel sağlayıcı devrededir.
 */
export function createOpenAiEmbeddingProvider(
  options: OpenAiEmbeddingOptions,
): EmbeddingProvider {
  const model = options.model?.trim() || DEFAULT_MODEL;
  const baseUrl = (options.baseUrl?.trim() || DEFAULT_BASE_URL).replace(/\/$/, '');
  const fetchImpl = options.fetchImpl ?? fetch;
  const billingSource = options.billingSource ?? 'platform_credit';

  return {
    id: 'openai',
    model,
    dimension: EMBEDDING_DIMENSION,
    billingSource,
    async embed(texts: string[]): Promise<number[][]> {
      if (texts.length === 0) {
        throw new EmbeddingError('EMBEDDING_EMPTY_INPUT');
      }

      const inputs = texts.map((text) => text.trim());
      if (inputs.some((text) => text.length === 0)) {
        throw new EmbeddingError('EMBEDDING_EMPTY_INPUT');
      }

      let response: Response;
      try {
        response = await fetchImpl(`${baseUrl}/embeddings`, {
          method: 'POST',
          headers: {
            authorization: `Bearer ${options.apiKey}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ model, input: inputs, dimensions: EMBEDDING_DIMENSION }),
        });
      } catch {
        throw new EmbeddingError('EMBEDDING_NETWORK_FAILED');
      }

      if (!response.ok) {
        throw new EmbeddingError(`EMBEDDING_HTTP_${response.status}`);
      }

      let payload: OpenAiEmbeddingResponse;
      try {
        payload = (await response.json()) as OpenAiEmbeddingResponse;
      } catch {
        throw new EmbeddingError('EMBEDDING_OUTPUT_INVALID');
      }

      const data = payload.data;
      if (!Array.isArray(data) || data.length !== inputs.length) {
        throw new EmbeddingError('EMBEDDING_OUTPUT_INVALID');
      }

      const vectors = data
        .slice()
        .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
        .map((item) => {
          if (!Array.isArray(item.embedding) || item.embedding.length !== EMBEDDING_DIMENSION) {
            throw new EmbeddingError('EMBEDDING_DIMENSION_MISMATCH');
          }

          const values = item.embedding.map((value) => Number(value));
          if (values.some((value) => !Number.isFinite(value))) {
            throw new EmbeddingError('EMBEDDING_VALUE_INVALID');
          }
          return values;
        });

      return vectors;
    },
  };
}

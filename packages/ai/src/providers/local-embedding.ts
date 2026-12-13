import {
  EMBEDDING_DIMENSION,
  EmbeddingError,
  type EmbeddingProvider,
} from '../embedding-types';

/** FNV-1a 32-bit; bağımlılıksız deterministik token indeksi için. */
function fnv1a(token: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < token.length; index += 1) {
    hash ^= token.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Küçük ve anahtar gerektirmeyen yerel embedding: hashing trick ile kelimeler
 * vektöre iz düşürülür. Aynı kelimeyi paylaşan metinler pozitif kosinüs
 * benzerliği alır; bu, kuyruk/bağlantı hattını sağlayıcı kararından bağımsız
 * olarak uçtan uca test etmeyi sağlar.
 */
export function embedTextDeterministic(
  text: string,
  dimension: number = EMBEDDING_DIMENSION,
): number[] {
  const vector = new Array<number>(dimension).fill(0);
  const tokens = text
    .toLocaleLowerCase('tr-TR')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 1);

  if (tokens.length === 0) {
    return vector;
  }

  for (const token of tokens) {
    const hash = fnv1a(token);
    const index = hash % dimension;
    const sign = (hash >>> 31) & 1 ? -1 : 1;
    vector[index] += sign;
  }

  let norm = 0;
  for (const value of vector) {
    norm += value * value;
  }

  if (norm === 0) {
    return vector;
  }

  const scale = 1 / Math.sqrt(norm);
  for (let index = 0; index < vector.length; index += 1) {
    vector[index] *= scale;
  }

  return vector;
}

/** Yerel, ağ çağrısı yapmayan sağlayıcı; `EMBEDDING_PROVIDER=local` (varsayılan). */
export class LocalEmbeddingProvider implements EmbeddingProvider {
  readonly id = 'local';
  readonly model = 'mindloom-hash-1536';
  readonly dimension = EMBEDDING_DIMENSION;
  readonly billingSource = 'platform_credit' as const;

  async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) {
      throw new EmbeddingError('EMBEDDING_EMPTY_INPUT');
    }

    return texts.map((text) => {
      const trimmed = text.trim();
      if (!trimmed) {
        throw new EmbeddingError('EMBEDDING_EMPTY_INPUT');
      }
      return embedTextDeterministic(trimmed, this.dimension);
    });
  }
}

import type { AiBillingSource } from './provider-types';

/** `node_embeddings.embedding` sütunu vector(1536); sağlayıcılar bu boyuta uymalı. */
export const EMBEDDING_DIMENSION = 1536;

export interface EmbeddingProvider {
  id: string;
  model: string;
  dimension: number;
  billingSource: AiBillingSource;
  embed(texts: string[]): Promise<number[][]>;
}

export class EmbeddingError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.name = 'EmbeddingError';
    this.code = code;
  }
}

/** pgvector metin gösterimi: `[0.1,0.2,...]` (PostgREST/RPC parametreleri için). */
export function toPgVector(values: number[]): string {
  if (values.length !== EMBEDDING_DIMENSION) {
    throw new EmbeddingError('EMBEDDING_DIMENSION_MISMATCH');
  }

  for (const value of values) {
    if (!Number.isFinite(value)) {
      throw new EmbeddingError('EMBEDDING_VALUE_INVALID');
    }
  }

  return `[${values.map((value) => value.toFixed(6)).join(',')}]`;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new EmbeddingError('EMBEDDING_DIMENSION_MISMATCH');
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let index = 0; index < a.length; index += 1) {
    dot += a[index] * b[index];
    normA += a[index] * a[index];
    normB += b[index] * b[index];
  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

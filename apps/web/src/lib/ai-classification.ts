import type { Layer1Enrichment } from '@mindloom/ai';

export interface AiClassificationRecord {
  summary: string;
  tags: string[];
  questions: string[];
  provider: string;
  model: string;
  appliedAt: string;
}

export interface ClassificationPatch {
  node_type?: string;
  title?: string;
  metadata: { ai: AiClassificationRecord };
}

/**
 * Katman-1 çıktısını düğüme uygulanabilir hale getirir. Başlık yalnızca boşsa
 * doldurulur; kullanıcının yazdığı/onayladığı başlık asla ezilmez. `node_type`
 * yalnızca varsayılan `quick_thought` değerinden yükseltilir.
 */
export function buildClassificationPatch(params: {
  currentNodeType: string;
  currentTitle: string;
  metadata: unknown;
  enrichment: Layer1Enrichment;
  provider: string;
  model: string;
  appliedAt: Date;
}): ClassificationPatch {
  const enrichment = params.enrichment;
  const existing =
    typeof params.metadata === 'object' && params.metadata !== null
      ? (params.metadata as Record<string, unknown>)
      : {};

  const patch: ClassificationPatch = {
    metadata: {
      ...existing,
      ai: {
        summary: enrichment.summary,
        tags: enrichment.tags.slice(0, 8),
        questions: enrichment.questions.slice(0, 5),
        provider: params.provider,
        model: params.model,
        appliedAt: params.appliedAt.toISOString(),
      } as AiClassificationRecord,
    },
  };

  if (params.currentNodeType === 'quick_thought' && enrichment.nodeType !== 'quick_thought') {
    patch.node_type = enrichment.nodeType;
  }

  if (params.currentTitle.trim().length === 0) {
    patch.title = enrichment.title;
  }

  return patch;
}

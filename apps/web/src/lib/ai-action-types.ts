import type { Layer1Enrichment } from '@mindloom/ai';

export type AiPreviewErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'AI_BLOCKED'
  | 'AI_PROVIDER_NOT_CONFIGURED'
  | 'QUOTA_EXCEEDED'
  | 'EMPTY_CONTENT'
  | 'CONTENT_TOO_LONG'
  | 'AI_FAILED';

export type AiPreviewState =
  | {
      status: 'success';
      preview: Layer1Enrichment;
      provider: string;
      model: string;
      estimatedCostUsd: number | null;
      analysisId: string | null;
      persisted: boolean;
      usedStub: boolean;
    }
  | { status: 'error'; code: AiPreviewErrorCode };

export type ApplyEnrichmentErrorCode =
  | 'INVALID_REQUEST'
  | 'INVALID_TITLE'
  | 'INVALID_TAGS'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'AI_BLOCKED'
  | 'UPDATE_FAILED';

export type ApplyEnrichmentState =
  | { status: 'success' }
  | { status: 'error'; code: ApplyEnrichmentErrorCode };

export type SynthesisErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'AI_BLOCKED'
  | 'AI_PROVIDER_NOT_CONFIGURED'
  | 'QUOTA_EXCEEDED'
  | 'NO_NEW_ENTRIES'
  | 'EMPTY_CONTENT'
  | 'CONTENT_TOO_LONG'
  | 'AI_FAILED'
  | 'NO_CHANGES'
  | 'LEDGER_FAILED'
  | 'SAVE_FAILED'
  | 'VERSION_CONFLICT';

export interface SynthesisPreviewData {
  analysisId: string;
  synthesizedContent: string;
  changeSummary: string;
  currentContent: string;
  currentVersionId: string;
  currentVersionNumber: number;
  sourceEntryCount: number;
}

export interface SynthesisPreviewSuccess {
  status: 'success';
  preview: SynthesisPreviewData;
  provider: string;
  model: string;
  estimatedCostUsd: number | null;
  usedStub: boolean;
}

export type SynthesisPreviewState =
  | SynthesisPreviewSuccess
  | { status: 'error'; code: SynthesisErrorCode };

export interface ApplySynthesisInput {
  ideaId: string;
  analysisId: string;
}

export type ApplySynthesisState =
  | { status: 'success'; versionId: string }
  | { status: 'error'; code: SynthesisErrorCode };

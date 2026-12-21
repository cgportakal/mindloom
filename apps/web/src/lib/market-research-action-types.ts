import type { MarketResearchView } from './market-research';

export type MarketResearchErrorCode =
  | 'INVALID_REQUEST'
  | 'INVALID_INPUT'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'AI_BLOCKED'
  | 'AI_PROVIDER_NOT_CONFIGURED'
  | 'QUOTA_EXCEEDED'
  | 'TOOL_NOT_CONFIGURED'
  | 'TOOL_FAILED'
  | 'NO_EVIDENCE'
  | 'CONTENT_TOO_LONG'
  | 'EMPTY_CONTENT'
  | 'AI_FAILED'
  | 'SAVE_FAILED';

export interface MarketResearchActionInput {
  ideaId: string;
  location: string;
  category: string;
  radiusMeters: number;
  locale: 'tr' | 'en';
}

export interface MarketResearchActionSuccess {
  status: 'success';
  report: MarketResearchView;
  provider: string;
  model: string;
  estimatedCostUsd: number | null;
  usedStub: boolean;
}

export type MarketResearchActionState =
  | MarketResearchActionSuccess
  | { status: 'error'; code: MarketResearchErrorCode };

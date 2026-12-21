import type { AdvisoryBoardView } from './advisory-board';

export type AdvisoryBoardErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'AI_BLOCKED'
  | 'AI_PROVIDER_NOT_CONFIGURED'
  | 'QUOTA_EXCEEDED'
  | 'CONTENT_TOO_LONG'
  | 'AI_FAILED'
  | 'SAVE_FAILED';

export interface AdvisoryBoardActionState {
  status: 'success';
  report: AdvisoryBoardView;
  provider: string;
  model: string;
  estimatedCostUsd: number | null;
  usedStub: boolean;
}

export type AdvisoryBoardActionResult =
  | AdvisoryBoardActionState
  | { status: 'error'; code: AdvisoryBoardErrorCode };

export interface CreatePivotBranchInput {
  ideaId: string;
  pivotIndex: number;
}

export type CreatePivotBranchResult =
  | { status: 'success'; branchName: string }
  | { status: 'error'; code: 'INVALID_REQUEST' | 'UNAUTHENTICATED' | 'NOT_FOUND' | 'PIVOT_INVALID' | 'CREATE_FAILED' };

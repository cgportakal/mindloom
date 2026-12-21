import type { ActionPlanView } from './action-plan';

export type ActionPlanErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'AI_BLOCKED'
  | 'AI_PROVIDER_NOT_CONFIGURED'
  | 'QUOTA_EXCEEDED'
  | 'CONTENT_TOO_LONG'
  | 'AI_FAILED'
  | 'SAVE_FAILED';

export interface ActionPlanActionResult {
  status: 'success';
  plan: ActionPlanView;
  provider: string;
  model: string;
  estimatedCostUsd: number | null;
  usedStub: boolean;
}

export type RunActionPlanResult =
  | ActionPlanActionResult
  | { status: 'error'; code: ActionPlanErrorCode };

export interface ImportActionPlanInput {
  ideaId: string;
  analysisId: string;
}

export type ImportActionPlanResult =
  | {
      status: 'success';
      taskCount: number;
      alreadyImported: boolean;
      stageUpdated: boolean;
    }
  | {
      status: 'error';
      code:
        | 'INVALID_REQUEST'
        | 'UNAUTHENTICATED'
        | 'NOT_FOUND'
        | 'IMPORT_FAILED'
        | 'UPDATE_FAILED';
    };

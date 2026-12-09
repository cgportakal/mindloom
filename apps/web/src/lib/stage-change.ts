import type { IdeaStage } from './ideas';
import { isIdeaStage } from './ideas';

export type StageActionErrorCode =
  | 'INVALID_REQUEST'
  | 'INVALID_STAGE'
  | 'SAME_STAGE'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'UPDATE_FAILED';

export type StageActionState =
  | { status: 'idle' }
  | { status: 'success'; stage: IdeaStage }
  | { status: 'error'; code: StageActionErrorCode };

export type StageValidation =
  | { ok: true; stage: IdeaStage }
  | { ok: false; code: 'INVALID_STAGE' | 'SAME_STAGE' };

export function validateStageChange(rawStage: unknown, currentStage: string): StageValidation {
  if (typeof rawStage !== 'string' || !isIdeaStage(rawStage)) {
    return { ok: false, code: 'INVALID_STAGE' };
  }

  if (rawStage === currentStage) {
    return { ok: false, code: 'SAME_STAGE' };
  }

  return { ok: true, stage: rawStage };
}

import type { SocraticSessionView } from './socratic';

export type SocraticErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'AI_BLOCKED'
  | 'AI_PROVIDER_NOT_CONFIGURED'
  | 'QUOTA_EXCEEDED'
  | 'EMPTY_CONTENT'
  | 'CONTENT_TOO_LONG'
  | 'AI_FAILED'
  | 'EMPTY_ANSWER'
  | 'ANSWER_TOO_LONG'
  | 'SESSION_NOT_FOUND'
  | 'SESSION_COMPLETE'
  | 'SAVE_FAILED';

export interface StartSocraticSessionSuccess {
  status: 'success';
  session: SocraticSessionView;
  provider: string;
  model: string;
  usedStub: boolean;
  persisted: boolean;
}

export type StartSocraticSessionState =
  | StartSocraticSessionSuccess
  | { status: 'error'; code: SocraticErrorCode };

export interface SubmitSocraticAnswerInput {
  ideaId: string;
  sessionId: string;
  answer: string;
  applyToDocument: boolean;
  locale: 'tr' | 'en';
}

export interface SubmitSocraticAnswerSuccess {
  status: 'success';
  session: SocraticSessionView;
  timelineEntryId: string;
  documentUpdated: boolean;
  persisted: boolean;
}

export type SubmitSocraticAnswerState =
  | SubmitSocraticAnswerSuccess
  | { status: 'error'; code: SocraticErrorCode };

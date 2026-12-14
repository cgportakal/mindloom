import {
  SOCRATIC_DIMENSIONS,
  isSocraticDimension,
  type SocraticCoach,
  type SocraticCoachResult,
  type SocraticDimension,
  type SocraticHistoryItem,
} from '@mindloom/ai';
import type { Messages } from '@mindloom/shared';
import { MAX_DOCUMENT_LENGTH } from './document';
import { combineNodeText, resolveTimelineTexts } from './node-media-text';

export const MAX_SOCRATIC_ANSWER_LENGTH = 5_000;
export const MAX_SOCRATIC_SUGGESTIONS = 3;

export const SOCRATIC_DIMENSION_LABEL_KEYS: Record<SocraticDimension, keyof Messages> = {
  problem: 'socraticDimProblem',
  audience: 'socraticDimAudience',
  location: 'socraticDimLocation',
  solution: 'socraticDimSolution',
  team: 'socraticDimTeam',
  capital: 'socraticDimCapital',
  revenue: 'socraticDimRevenue',
  timing: 'socraticDimTiming',
};

export interface StoredAssistantMessage {
  role: 'assistant';
  content: string;
  dimension: SocraticDimension | null;
  suggestions: string[];
  missingDimensions: SocraticDimension[];
  completenessScore: number;
  at: string;
}

export interface StoredUserMessage {
  role: 'user';
  content: string;
  at: string;
  timelineEntryId?: string;
}

export type StoredSocraticMessage = StoredAssistantMessage | StoredUserMessage;

export interface StoredSocraticPending {
  question: string;
  dimension: SocraticDimension;
  suggestions: string[];
}

export interface StoredSocraticSession {
  id: string;
  messages: StoredSocraticMessage[];
  pending: StoredSocraticPending | null;
  completenessScore: number;
  missingDimensions: SocraticDimension[];
  updatedAt: string;
}

export interface SocraticSessionView {
  id: string;
  status: 'active' | 'complete';
  pending: StoredSocraticPending | null;
  completenessScore: number;
  missingDimensions: SocraticDimension[];
  updatedAt: string;
}

export interface SocraticTimelineTextRow {
  id: string;
  body_md?: string | null;
  transcript_text: string | null;
  ocr_text: string | null;
  extracted_text: string | null;
}

export interface SocraticTimelineRevisionRow {
  timeline_entry_id: string;
  corrected_text: string;
}

export interface SocraticAnalysisRow {
  workspace_id: string;
  node_id: string;
  branch_id: string | null;
  requested_by: string;
  analysis_type: 'socratic_coach';
  status: 'completed';
  provider_model: string;
  billing_source: 'platform_credit' | 'user_byok';
  prompt_tokens: number;
  completion_tokens: number;
  estimated_cost_usd: number;
  result_markdown: string;
  result_structured: SocraticCoach & { session_id: string | null };
  completed_at: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseDimension(value: unknown): SocraticDimension | null {
  return isSocraticDimension(value) ? value : null;
}

function parseDimensionList(value: unknown): SocraticDimension[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const result: SocraticDimension[] = [];
  for (const item of value) {
    if (isSocraticDimension(item) && !result.includes(item)) {
      result.push(item);
    }
  }
  return result;
}

function parseSuggestionList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item.length <= 200)
    .slice(0, MAX_SOCRATIC_SUGGESTIONS);
}

function parseStoredMessage(value: unknown): StoredSocraticMessage | null {
  if (!isRecord(value)) {
    return null;
  }

  const role = value.role;
  const content = typeof value.content === 'string' ? value.content : null;
  const at = typeof value.at === 'string' ? value.at : null;

  if (!content || !at) {
    return null;
  }

  if (role === 'user') {
    return {
      role: 'user',
      content,
      at,
      ...(typeof value.timelineEntryId === 'string'
        ? { timelineEntryId: value.timelineEntryId }
        : {}),
    };
  }

  if (role === 'assistant') {
    const score =
      typeof value.completenessScore === 'number' &&
      Number.isFinite(value.completenessScore)
        ? Math.max(0, Math.min(100, Math.round(value.completenessScore)))
        : 0;

    return {
      role: 'assistant',
      content,
      dimension: parseDimension(value.dimension),
      suggestions: parseSuggestionList(value.suggestions),
      missingDimensions: parseDimensionList(value.missingDimensions),
      completenessScore: score,
      at,
    };
  }

  return null;
}

export function parseStoredSocraticSession(row: unknown): StoredSocraticSession | null {
  if (!isRecord(row)) {
    return null;
  }

  const id = typeof row.id === 'string' ? row.id : null;
  const updatedAt = typeof row.updated_at === 'string' ? row.updated_at : null;
  if (!id || !updatedAt) {
    return null;
  }

  const messages = Array.isArray(row.messages)
    ? row.messages
        .map(parseStoredMessage)
        .filter((item): item is StoredSocraticMessage => item !== null)
    : [];

  let pending: StoredSocraticPending | null = null;
  if (Array.isArray(row.unanswered_questions) && row.unanswered_questions.length > 0) {
    const candidate = row.unanswered_questions[0];
    if (isRecord(candidate) && typeof candidate.question === 'string' && candidate.question.trim()) {
      const dimension = parseDimension(candidate.dimension);
      if (dimension) {
        pending = {
          question: candidate.question.trim(),
          dimension,
          suggestions: parseSuggestionList(candidate.suggestions),
        };
      }
    }
  }

  const completenessScore =
    typeof row.completeness_score === 'number' &&
    Number.isFinite(row.completeness_score)
      ? Math.max(0, Math.min(100, Math.round(row.completeness_score)))
      : 0;

  const latestAssistant = [...messages].reverse().find(
    (message): message is StoredAssistantMessage => message.role === 'assistant',
  );

  const missingDimensions =
    latestAssistant?.missingDimensions ??
    (completenessScore >= 100 ? [] : [...SOCRATIC_DIMENSIONS]);

  return {
    id,
    messages,
    pending,
    completenessScore,
    missingDimensions,
    updatedAt,
  };
}

export function toSocraticSessionView(session: StoredSocraticSession): SocraticSessionView {
  return {
    id: session.id,
    status: session.pending ? 'active' : 'complete',
    pending: session.pending,
    completenessScore: session.completenessScore,
    missingDimensions: session.missingDimensions,
    updatedAt: session.updatedAt,
  };
}

export function buildSocraticHistory(messages: StoredSocraticMessage[]): SocraticHistoryItem[] {
  const history: SocraticHistoryItem[] = [];
  let pendingQuestion: string | null = null;

  for (const message of messages) {
    if (message.role === 'assistant') {
      pendingQuestion = message.content.trim() ? message.content.trim() : null;
      continue;
    }

    if (pendingQuestion) {
      history.push({ question: pendingQuestion, answer: message.content });
      pendingQuestion = null;
    }
  }

  return history;
}

export function buildAssistantMessage(
  coach: SocraticCoach,
  at: string,
): StoredAssistantMessage {
  return {
    role: 'assistant',
    content: coach.nextQuestion ?? '',
    dimension: coach.focusDimension,
    suggestions: coach.suggestions,
    missingDimensions: coach.missingDimensions,
    completenessScore: coach.completenessScore,
    at,
  };
}

export function buildUserMessage(
  content: string,
  at: string,
  timelineEntryId?: string,
): StoredUserMessage {
  return {
    role: 'user',
    content,
    at,
    ...(timelineEntryId ? { timelineEntryId } : {}),
  };
}

export function buildSocraticPending(coach: SocraticCoach): StoredSocraticPending[] {
  if (coach.isComplete || !coach.nextQuestion || !coach.focusDimension) {
    return [];
  }

  return [
    {
      question: coach.nextQuestion,
      dimension: coach.focusDimension,
      suggestions: coach.suggestions,
    },
  ];
}

export function buildTimelineCoachText(
  rows: SocraticTimelineTextRow[],
  revisions: SocraticTimelineRevisionRow[],
): string {
  const notes = rows.map((row) => row.body_md ?? '');
  const mediaTexts = resolveTimelineTexts(rows, revisions);
  return combineNodeText('', [...notes, ...mediaTexts]);
}

export function appendSocraticAnswerToDocument(
  currentContent: string,
  section: {
    heading: string;
    questionLabel: string;
    answerLabel: string;
    question: string;
    answer: string;
  },
): { ok: true; content: string } | { ok: false; code: 'CONTENT_TOO_LONG' } {
  const block = [
    `## ${section.heading}`,
    `**${section.questionLabel}:** ${section.question}`,
    `**${section.answerLabel}:** ${section.answer}`,
  ].join('\n');
  const base = currentContent.trimEnd();
  const content = base ? `${base}\n\n${block}` : block;

  if (content.length > MAX_DOCUMENT_LENGTH) {
    return { ok: false, code: 'CONTENT_TOO_LONG' };
  }

  return { ok: true, content };
}

export type SocraticAnswerValidation =
  | { ok: true; text: string }
  | { ok: false; code: 'EMPTY_ANSWER' | 'ANSWER_TOO_LONG' };

export function validateSocraticAnswer(raw: unknown): SocraticAnswerValidation {
  if (typeof raw !== 'string') {
    return { ok: false, code: 'EMPTY_ANSWER' };
  }

  const text = raw.trim();
  if (!text) {
    return { ok: false, code: 'EMPTY_ANSWER' };
  }
  if (text.length > MAX_SOCRATIC_ANSWER_LENGTH) {
    return { ok: false, code: 'ANSWER_TOO_LONG' };
  }

  return { ok: true, text };
}

export function buildSocraticAnalysisRow(params: {
  workspaceId: string;
  nodeId: string;
  branchId: string | null;
  userId: string;
  result: SocraticCoachResult;
  sessionId: string | null;
  at?: string;
}): SocraticAnalysisRow {
  const { workspaceId, nodeId, branchId, userId, result, sessionId } = params;

  return {
    workspace_id: workspaceId,
    node_id: nodeId,
    branch_id: branchId,
    requested_by: userId,
    analysis_type: 'socratic_coach',
    status: 'completed',
    provider_model: result.model,
    billing_source: result.billingSource,
    prompt_tokens: result.usage.promptTokens,
    completion_tokens: result.usage.completionTokens,
    estimated_cost_usd: result.estimatedCostUsd ?? 0,
    result_markdown: result.coach.nextQuestion ?? '',
    result_structured: { ...result.coach, session_id: sessionId },
    completed_at: params.at ?? new Date().toISOString(),
  };
}

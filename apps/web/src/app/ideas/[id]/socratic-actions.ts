'use server';

import {
  AiGatewayError,
  coachSocraticSession,
  type EnrichmentProvider,
} from '@mindloom/ai';
import { getMessages, type Locale } from '@mindloom/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { resolveEnrichmentProvider } from '../../../lib/ai-provider';
import { resolveEnrichmentProviderForUser } from '../../../lib/ai-provider-resolve';
import { getAiQuotaError } from '../../../lib/ai-quota';
import { isUuid } from '../../../lib/ideas';
import {
  appendSocraticAnswerToDocument,
  buildAssistantMessage,
  buildSocraticAnalysisRow,
  buildSocraticHistory,
  buildSocraticPending,
  buildTimelineCoachText,
  buildUserMessage,
  parseStoredSocraticSession,
  SOCRATIC_DIMENSION_LABEL_KEYS,
  toSocraticSessionView,
  validateSocraticAnswer,
  type SocraticTimelineRevisionRow,
  type SocraticTimelineTextRow,
} from '../../../lib/socratic';
import type {
  SocraticErrorCode,
  StartSocraticSessionState,
  SubmitSocraticAnswerInput,
  SubmitSocraticAnswerState,
} from '../../../lib/socratic-action-types';
import { createSupabaseAdminClient } from '../../../lib/supabase/admin';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

interface SocraticNodeRow {
  id: string;
  workspace_id: string;
  title: string;
  current_content_md: string;
  active_branch_id: string | null;
  allow_ai_processing: boolean;
  is_vault: boolean;
}

function isLocaleValue(value: unknown): value is Locale {
  return value === 'tr' || value === 'en';
}

function mapError(error: unknown): SocraticErrorCode {
  if (error instanceof AiGatewayError) {
    if (error.code === 'AI_INPUT_EMPTY') {
      return 'EMPTY_CONTENT';
    }
    if (error.code === 'AI_INPUT_TOO_LONG') {
      return 'CONTENT_TOO_LONG';
    }
    if (error.code === 'AI_PROVIDER_UNSUPPORTED') {
      return 'AI_PROVIDER_NOT_CONFIGURED';
    }
  }

  if (error instanceof Error && error.message === 'AI_PROCESSING_BLOCKED_BY_PRIVACY') {
    return 'AI_BLOCKED';
  }

  return 'AI_FAILED';
}

async function resolveCoachProvider(userId: string): Promise<EnrichmentProvider | null> {
  try {
    const admin = createSupabaseAdminClient();
    const provider = await resolveEnrichmentProviderForUser(admin, userId);
    if (provider) {
      return provider;
    }
  } catch {
    // Server-only admin key may be absent in local preview; fall back to env provider.
  }

  try {
    return resolveEnrichmentProvider();
  } catch {
    return null;
  }
}

async function loadCoachTimelineText(
  supabase: SupabaseClient,
  nodeId: string,
): Promise<string> {
  const [timelineResult, revisionResult] = await Promise.all([
    supabase
      .from('timeline_entries')
      .select('id, body_md, transcript_text, ocr_text, extracted_text')
      .eq('node_id', nodeId)
      .order('created_at', { ascending: true })
      .limit(200),
    supabase
      .from('timeline_entry_revisions')
      .select('timeline_entry_id, corrected_text, created_at')
      .eq('node_id', nodeId)
      .order('created_at', { ascending: false })
      .limit(200),
  ]);

  const rows =
    !timelineResult.error && Array.isArray(timelineResult.data)
      ? (timelineResult.data as SocraticTimelineTextRow[])
      : [];
  const revisions =
    !revisionResult.error && Array.isArray(revisionResult.data)
      ? (revisionResult.data as SocraticTimelineRevisionRow[])
      : [];

  return buildTimelineCoachText(rows, revisions);
}

async function recordSocraticLedger(params: {
  workspaceId: string;
  nodeId: string;
  branchId: string | null;
  userId: string;
  sessionId: string | null;
  result: Awaited<ReturnType<typeof coachSocraticSession>>;
}): Promise<boolean> {
  try {
    const admin = createSupabaseAdminClient();
    const row = buildSocraticAnalysisRow({
      workspaceId: params.workspaceId,
      nodeId: params.nodeId,
      branchId: params.branchId,
      userId: params.userId,
      result: params.result,
      sessionId: params.sessionId,
    });
    const { error } = await admin.from('ai_analyses').insert(row);
    return !error;
  } catch {
    return false;
  }
}

export async function startSocraticSession(
  ideaId: string,
  locale: 'tr' | 'en',
): Promise<StartSocraticSessionState> {
  if (!isUuid(ideaId) || !isLocaleValue(locale)) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: nodeData } = await supabase
    .from('mind_nodes')
    .select(
      'id, workspace_id, title, current_content_md, active_branch_id, allow_ai_processing, is_vault',
    )
    .eq('id', ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as SocraticNodeRow;
  if (node.is_vault || !node.allow_ai_processing) {
    return { status: 'error', code: 'AI_BLOCKED' };
  }

  const timelineText = await loadCoachTimelineText(supabase, node.id);
  const hasContext =
    node.title.trim().length > 0 ||
    node.current_content_md.trim().length > 0 ||
    timelineText.trim().length > 0;
  if (!hasContext) {
    return { status: 'error', code: 'EMPTY_CONTENT' };
  }

  const quotaError = await getAiQuotaError(user.id);
  if (quotaError) {
    return { status: 'error', code: quotaError };
  }

  const provider = await resolveCoachProvider(user.id);
  if (!provider) {
    return { status: 'error', code: 'AI_PROVIDER_NOT_CONFIGURED' };
  }

  let result: Awaited<ReturnType<typeof coachSocraticSession>>;
  try {
    result = await coachSocraticSession(
      {
        title: node.title,
        contentMd: node.current_content_md,
        timelineText,
        history: [],
        locale,
        currencyCode: locale === 'tr' ? 'TRY' : 'USD',
        privacy: {
          allowAiProcessing: node.allow_ai_processing,
          isVault: node.is_vault,
        },
      },
      provider,
    );
  } catch (error) {
    return { status: 'error', code: mapError(error) };
  }

  const now = new Date().toISOString();
  const assistantMessage = buildAssistantMessage(result.coach, now);
  const pending = buildSocraticPending(result.coach);

  const { data: insertedData, error: sessionError } = await supabase
    .from('ai_sessions')
    .insert({
      workspace_id: node.workspace_id,
      node_id: node.id,
      branch_id: node.active_branch_id,
      created_by: user.id,
      session_mode: 'socratic_5w1h',
      messages: [assistantMessage],
      unanswered_questions: pending,
      completeness_score: result.coach.completenessScore,
    })
    .select('id, updated_at')
    .single();

  const inserted = !sessionError && insertedData
    ? (insertedData as { id: string; updated_at?: string })
    : null;
  const sessionId = inserted?.id ?? null;

  const persisted = await recordSocraticLedger({
    workspaceId: node.workspace_id,
    nodeId: node.id,
    branchId: node.active_branch_id,
    userId: user.id,
    sessionId,
    result,
  });

  if (!sessionId) {
    return { status: 'error', code: 'SAVE_FAILED' };
  }

  revalidatePath(`/ideas/${ideaId}`);

  return {
    status: 'success',
    session: toSocraticSessionView({
      id: sessionId,
      messages: [assistantMessage],
      pending: pending[0] ?? null,
      completenessScore: result.coach.completenessScore,
      missingDimensions: result.coach.missingDimensions,
      updatedAt: inserted?.updated_at ?? now,
    }),
    provider: result.provider,
    model: result.model,
    usedStub: result.provider === 'stub',
    persisted,
  };
}

export async function submitSocraticAnswer(
  input: SubmitSocraticAnswerInput,
): Promise<SubmitSocraticAnswerState> {
  if (
    !input ||
    typeof input.ideaId !== 'string' ||
    typeof input.sessionId !== 'string' ||
    !isUuid(input.ideaId) ||
    !isUuid(input.sessionId) ||
    !isLocaleValue(input.locale)
  ) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const validation = validateSocraticAnswer(input.answer);
  if (!validation.ok) {
    return { status: 'error', code: validation.code };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: nodeData } = await supabase
    .from('mind_nodes')
    .select(
      'id, workspace_id, title, current_content_md, active_branch_id, allow_ai_processing, is_vault',
    )
    .eq('id', input.ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as SocraticNodeRow;
  if (node.is_vault || !node.allow_ai_processing) {
    return { status: 'error', code: 'AI_BLOCKED' };
  }

  const { data: sessionData, error: sessionError } = await supabase
    .from('ai_sessions')
    .select('id, messages, unanswered_questions, completeness_score, updated_at')
    .eq('id', input.sessionId)
    .eq('node_id', node.id)
    .eq('workspace_id', node.workspace_id)
    .eq('created_by', user.id)
    .maybeSingle();

  if (sessionError || !sessionData) {
    return { status: 'error', code: 'SESSION_NOT_FOUND' };
  }

  const session = parseStoredSocraticSession(sessionData);
  if (!session) {
    return { status: 'error', code: 'SESSION_NOT_FOUND' };
  }
  if (!session.pending) {
    return { status: 'error', code: 'SESSION_COMPLETE' };
  }

  const dict = getMessages(input.locale);
  const question = session.pending;
  const applyToDocument = input.applyToDocument === true;

  let nextDocumentContent: string | null = null;
  if (applyToDocument) {
    const dimensionLabel = dict[SOCRATIC_DIMENSION_LABEL_KEYS[question.dimension]];
    const appended = appendSocraticAnswerToDocument(node.current_content_md, {
      heading: `5N1K — ${dimensionLabel}`,
      questionLabel: dict.socraticDocQuestionLabel,
      answerLabel: dict.socraticDocAnswerLabel,
      question: question.question,
      answer: validation.text,
    });
    if (!appended.ok) {
      return { status: 'error', code: 'CONTENT_TOO_LONG' };
    }
    nextDocumentContent = appended.content;
  }

  const quotaError = await getAiQuotaError(user.id);
  if (quotaError) {
    return { status: 'error', code: quotaError };
  }

  const provider = await resolveCoachProvider(user.id);
  if (!provider) {
    return { status: 'error', code: 'AI_PROVIDER_NOT_CONFIGURED' };
  }

  const timelineText = await loadCoachTimelineText(supabase, node.id);
  const history = [
    ...buildSocraticHistory(session.messages),
    { question: question.question, answer: validation.text },
  ];

  let result: Awaited<ReturnType<typeof coachSocraticSession>>;
  try {
    result = await coachSocraticSession(
      {
        title: node.title,
        contentMd: node.current_content_md,
        timelineText,
        history,
        locale: input.locale,
        currencyCode: input.locale === 'tr' ? 'TRY' : 'USD',
        privacy: {
          allowAiProcessing: node.allow_ai_processing,
          isVault: node.is_vault,
        },
      },
      provider,
    );
  } catch (error) {
    return { status: 'error', code: mapError(error) };
  }

  const { data: timelineData, error: timelineError } = await supabase
    .from('timeline_entries')
    .insert({
      workspace_id: node.workspace_id,
      node_id: node.id,
      branch_id: node.active_branch_id,
      created_by: user.id,
      entry_type: 'socratic_qa',
      body_md: validation.text,
      structured_payload: {
        session_id: session.id,
        question: question.question,
        dimension: question.dimension,
        suggestions: question.suggestions,
      },
      client_mutation_id: crypto.randomUUID(),
    })
    .select('id')
    .single();

  if (timelineError || !timelineData) {
    return { status: 'error', code: 'SAVE_FAILED' };
  }
  const timelineEntryId = (timelineData as { id: string }).id;

  let documentUpdated = false;
  if (nextDocumentContent !== null) {
    const { error: commitError } = await supabase.rpc('commit_node_version', {
      p_node_id: node.id,
      p_title: node.title,
      p_content_md: nextDocumentContent,
      p_change_summary: dict.socraticDocumentSummary,
      p_author_kind: 'user',
    });
    documentUpdated = !commitError;
  }

  const now = new Date().toISOString();
  const nextMessages = [
    ...session.messages,
    buildUserMessage(validation.text, now, timelineEntryId),
    buildAssistantMessage(result.coach, now),
  ];
  const nextPending = buildSocraticPending(result.coach);

  const { error: updateError } = await supabase
    .from('ai_sessions')
    .update({
      messages: nextMessages,
      unanswered_questions: nextPending,
      completeness_score: result.coach.completenessScore,
    })
    .eq('id', session.id)
    .eq('node_id', node.id)
    .eq('workspace_id', node.workspace_id)
    .eq('created_by', user.id);

  if (updateError) {
    return { status: 'error', code: 'SAVE_FAILED' };
  }

  const persisted = await recordSocraticLedger({
    workspaceId: node.workspace_id,
    nodeId: node.id,
    branchId: node.active_branch_id,
    userId: user.id,
    sessionId: session.id,
    result,
  });

  revalidatePath(`/ideas/${input.ideaId}`);
  revalidatePath('/');

  return {
    status: 'success',
    session: toSocraticSessionView({
      id: session.id,
      messages: nextMessages,
      pending: nextPending[0] ?? null,
      completenessScore: result.coach.completenessScore,
      missingDimensions: result.coach.missingDimensions,
      updatedAt: now,
    }),
    timelineEntryId,
    documentUpdated,
    persisted,
  };
}

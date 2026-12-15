import {
  DocumentSynthesisSchema,
  type DocumentSynthesis,
  type DocumentSynthesisResult,
} from '@mindloom/ai';
import type { Messages } from '@mindloom/shared';
import { entryTypeLabel } from './ideas';

export const SYNTHESIS_ENTRY_TYPES = new Set([
  'text_note',
  'voice_memo',
  'image_capture',
  'video_capture',
  'document_capture',
  'web_clip',
  'ai_insight',
  'socratic_qa',
]);

export interface SynthesisTimelineRow {
  id: string;
  entry_type: string;
  body_md: string | null;
  transcript_text: string | null;
  ocr_text: string | null;
  extracted_text: string | null;
  structured_payload: { question?: string } | null;
  created_at: string;
}

export interface SynthesisTimelineRevisionRow {
  timeline_entry_id: string;
  corrected_text: string;
  created_at: string;
}

export interface SynthesisSourceEntry {
  id: string;
  label: string;
  text: string;
}

export interface SynthesisAnalysisRow {
  workspace_id: string;
  node_id: string;
  branch_id: string | null;
  requested_by: string;
  analysis_type: 'document_synthesis';
  status: 'completed';
  provider_model: string;
  billing_source: 'platform_credit' | 'user_byok';
  prompt_tokens: number;
  completion_tokens: number;
  estimated_cost_usd: number;
  result_markdown: string;
  result_structured: DocumentSynthesis & {
    sourceVersionId: string;
    sourceVersionNumber: number;
    sourceEntryCount: number;
  };
  completed_at: string;
}

export interface StoredSynthesisAnalysis {
  id: string;
  synthesis: DocumentSynthesis;
  sourceVersionId: string;
  sourceVersionNumber: number | null;
  sourceEntryCount: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pushUnique(parts: string[], value: string | null | undefined): void {
  const trimmed = (value ?? '').trim();
  if (trimmed && !parts.includes(trimmed)) {
    parts.push(trimmed);
  }
}

/**
 * Son ana doküman sürümünden sonra eklenen anlamlı timeline kayıtlarını ve
 * eski bir kayda sonradan eklenen transkript/OCR düzeltmelerini sentez
 * kaynağı olarak toplar. Sürüm/aşama/dal olayları sentez girdisi değildir.
 */
export function buildSynthesisSourceEntries(
  rows: SynthesisTimelineRow[],
  revisions: SynthesisTimelineRevisionRow[],
  headCreatedAt: string,
  messages: Messages,
): SynthesisSourceEntry[] {
  const headTime = Date.parse(headCreatedAt);
  if (!Number.isFinite(headTime)) {
    return [];
  }

  const latestRevisionByEntry = new Map<string, SynthesisTimelineRevisionRow>();
  const sortedRevisions = [...revisions].sort(
    (left, right) => Date.parse(right.created_at) - Date.parse(left.created_at),
  );
  for (const revision of sortedRevisions) {
    if (!latestRevisionByEntry.has(revision.timeline_entry_id)) {
      latestRevisionByEntry.set(revision.timeline_entry_id, revision);
    }
  }

  const sortedRows = [...rows].sort(
    (left, right) => Date.parse(left.created_at) - Date.parse(right.created_at),
  );
  const entries: SynthesisSourceEntry[] = [];

  for (const row of sortedRows) {
    if (!SYNTHESIS_ENTRY_TYPES.has(row.entry_type)) {
      continue;
    }

    const entryTime = Date.parse(row.created_at);
    const isNewEntry = Number.isFinite(entryTime) && entryTime > headTime;
    const latestRevision = latestRevisionByEntry.get(row.id);
    const hasNewRevision =
      latestRevision !== undefined &&
      Number.isFinite(Date.parse(latestRevision.created_at)) &&
      Date.parse(latestRevision.created_at) > headTime;

    if (!isNewEntry && !hasNewRevision) {
      continue;
    }

    const parts: string[] = [];
    const question =
      row.entry_type === 'socratic_qa' ? row.structured_payload?.question?.trim() : '';

    if (question) {
      parts.push(`${messages.socraticQuestionMeta}: ${question}`);
    }
    pushUnique(parts, row.body_md);

    if (latestRevision) {
      pushUnique(parts, latestRevision.corrected_text);
    } else {
      pushUnique(parts, row.transcript_text);
      pushUnique(parts, row.ocr_text);
      pushUnique(parts, row.extracted_text);
    }

    if (parts.length === 0) {
      continue;
    }

    entries.push({
      id: row.id,
      label: entryTypeLabel(row.entry_type, messages),
      text: parts.join('\n'),
    });
  }

  return entries;
}

export function formatSynthesisTimelineText(entries: SynthesisSourceEntry[]): string {
  return entries
    .map((entry, index) => `### ${index + 1}. ${entry.label}\n${entry.text}`)
    .join('\n\n');
}

export function buildSynthesisAnalysisRow(params: {
  workspaceId: string;
  nodeId: string;
  branchId: string | null;
  userId: string;
  result: DocumentSynthesisResult;
  sourceVersionId: string;
  sourceVersionNumber: number;
  sourceEntryCount: number;
  at?: string;
}): SynthesisAnalysisRow {
  const {
    workspaceId,
    nodeId,
    branchId,
    userId,
    result,
    sourceVersionId,
    sourceVersionNumber,
    sourceEntryCount,
  } = params;

  return {
    workspace_id: workspaceId,
    node_id: nodeId,
    branch_id: branchId,
    requested_by: userId,
    analysis_type: 'document_synthesis',
    status: 'completed',
    provider_model: result.model,
    billing_source: result.billingSource,
    prompt_tokens: result.usage.promptTokens,
    completion_tokens: result.usage.completionTokens,
    estimated_cost_usd: result.estimatedCostUsd ?? 0,
    result_markdown: result.synthesis.changeSummary,
    result_structured: {
      ...result.synthesis,
      sourceVersionId,
      sourceVersionNumber,
      sourceEntryCount,
    },
    completed_at: params.at ?? new Date().toISOString(),
  };
}

export function parseSynthesisAnalysisRow(row: unknown): StoredSynthesisAnalysis | null {
  if (!isRecord(row) || typeof row.id !== 'string' || !isRecord(row.result_structured)) {
    return null;
  }

  const structured = row.result_structured;
  const parsed = DocumentSynthesisSchema.safeParse({
    synthesizedContent: structured.synthesizedContent,
    changeSummary: structured.changeSummary,
  });

  if (!parsed.success) {
    return null;
  }

  const sourceVersionId =
    typeof structured.sourceVersionId === 'string' ? structured.sourceVersionId : null;
  if (!sourceVersionId) {
    return null;
  }

  const sourceVersionNumber =
    typeof structured.sourceVersionNumber === 'number' &&
    Number.isFinite(structured.sourceVersionNumber)
      ? structured.sourceVersionNumber
      : null;
  const sourceEntryCount =
    typeof structured.sourceEntryCount === 'number' &&
    Number.isFinite(structured.sourceEntryCount)
      ? Math.max(0, Math.round(structured.sourceEntryCount))
      : 0;

  return {
    id: row.id,
    synthesis: parsed.data,
    sourceVersionId,
    sourceVersionNumber,
    sourceEntryCount,
  };
}

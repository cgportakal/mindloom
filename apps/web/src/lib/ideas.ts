import type { Messages } from '@mindloom/shared';

export const IDEA_STAGES = ['seed', 'sprout', 'project', 'archived'] as const;

export type IdeaStage = (typeof IDEA_STAGES)[number];

export type StageLabelKey =
  | 'stageSeed'
  | 'stageSprout'
  | 'stageProject'
  | 'stageArchived';

export type EntryTypeLabelKey =
  | 'entryTextNote'
  | 'entryVoiceMemo'
  | 'entryImageCapture'
  | 'entryVideo'
  | 'entryDocument'
  | 'entryWebClip'
  | 'entryAiInsight'
  | 'entrySocraticQa'
  | 'entryStageChange'
  | 'entryVersionSnapshot'
  | 'entryBranchFork'
  | 'entryBranchMerge';

const STAGE_LABEL_KEYS: Record<IdeaStage, StageLabelKey> = {
  seed: 'stageSeed',
  sprout: 'stageSprout',
  project: 'stageProject',
  archived: 'stageArchived',
};

const ENTRY_TYPE_LABEL_KEYS: Record<string, EntryTypeLabelKey> = {
  text_note: 'entryTextNote',
  voice_memo: 'entryVoiceMemo',
  image_capture: 'entryImageCapture',
  video_capture: 'entryVideo',
  document_capture: 'entryDocument',
  web_clip: 'entryWebClip',
  ai_insight: 'entryAiInsight',
  socratic_qa: 'entrySocraticQa',
  stage_change: 'entryStageChange',
  version_snapshot: 'entryVersionSnapshot',
  branch_fork: 'entryBranchFork',
  branch_merge: 'entryBranchMerge',
};

/** Zaman tünelinde uzun belge metninin yalnızca başını göster. */
export const DOCUMENT_PREVIEW_CHARS = 4000;

export function previewDocumentText(text: string): { text: string; truncated: boolean } {
  const trimmed = text.trim();
  if (trimmed.length <= DOCUMENT_PREVIEW_CHARS) {
    return { text: trimmed, truncated: false };
  }

  return {
    text: `${trimmed.slice(0, DOCUMENT_PREVIEW_CHARS).trimEnd()}…`,
    truncated: true,
  };
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_SEARCH_LENGTH = 200;

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function isUuid(value: string | undefined): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

export function isIdeaStage(value: string | undefined): value is IdeaStage {
  return IDEA_STAGES.includes(value as IdeaStage);
}

export function parseStageFilter(value: string | undefined): IdeaStage | null {
  return isIdeaStage(value) ? value : null;
}

export function stageLabelKey(stage: string): StageLabelKey | null {
  return isIdeaStage(stage) ? STAGE_LABEL_KEYS[stage] : null;
}

export function entryTypeLabelKey(entryType: string): EntryTypeLabelKey | null {
  return ENTRY_TYPE_LABEL_KEYS[entryType] ?? null;
}

export function getIdeaTitle(title: string, contentMd: string): string {
  const cleanTitle = title.trim();
  if (cleanTitle) {
    return cleanTitle;
  }

  const firstLine = contentMd.split(/\r?\n/, 1)[0] ?? '';
  return firstLine.trim();
}

export function getIdeaExcerpt(contentMd: string, maxLength = 140): string {
  const normalized = contentMd.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }

  const candidate = normalized.slice(0, maxLength);
  const lastSpace = candidate.lastIndexOf(' ');
  const safeCut = lastSpace > maxLength * 0.6 ? candidate.slice(0, lastSpace) : candidate;

  return `${safeCut.trimEnd()}…`;
}

export function buildIdeaSearchQuery(raw: string | undefined): string | null {
  const value = raw?.trim() ?? '';
  if (!value) {
    return null;
  }

  return value.slice(0, MAX_SEARCH_LENGTH);
}

export function buildIdeaHref(stage: IdeaStage | null, rawQuery: string | undefined): string {
  const params = new URLSearchParams();
  if (stage) {
    params.set('stage', stage);
  }

  const query = buildIdeaSearchQuery(rawQuery);
  if (query) {
    params.set('q', query);
  }

  const search = params.toString();
  return search ? `/?${search}` : '/';
}

export function stageLabel(stage: string, messages: Messages): string | null {
  const key = stageLabelKey(stage);
  return key ? messages[key] : null;
}

export function entryTypeLabel(entryType: string, messages: Messages): string {
  const key = entryTypeLabelKey(entryType);
  return key ? messages[key] : entryType;
}

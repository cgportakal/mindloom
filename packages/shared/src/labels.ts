import type { Messages } from './i18n';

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

export function entryTypeLabelKey(entryType: string): EntryTypeLabelKey | null {
  return ENTRY_TYPE_LABEL_KEYS[entryType] ?? null;
}

export function entryTypeLabel(entryType: string, messages: Messages): string {
  const key = entryTypeLabelKey(entryType);
  return key ? messages[key] : entryType;
}

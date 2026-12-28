import type { SupabaseClient } from '@supabase/supabase-js';
import {
  buildMobileAttachment,
  type MobileAttachment,
  type MobileAttachmentRow,
} from '../media/attachments';
import {
  resolveSignedUrls,
  signedUrlKey,
  type SignedUrlItem,
} from '../media/signed-urls';

export interface MobileIdeaRow {
  id: string;
  title: string;
  current_content_md: string;
  updated_at: string;
}

export interface MobileIdeaDetail extends MobileIdeaRow {
  workspace_id: string;
  active_branch_id: string | null;
  is_vault: boolean;
  allow_ai_processing: boolean;
}

export interface MobileIdeaAccess {
  id: string;
  is_vault: boolean;
}

export interface MobileVersionRow {
  id: string;
  version_number: number;
  author_kind: string;
  change_summary: string | null;
  created_at: string;
}

export interface MobileTimelineEntry {
  id: string;
  entry_type: string;
  body_md: string;
  transcript_text: string | null;
  ocr_text: string | null;
  extracted_text: string | null;
  structured_payload: { question?: string; dimension?: string } | null;
  created_at: string;
}

export interface MobileTimelineRevision {
  id: string;
  timeline_entry_id: string;
  corrected_text: string;
  created_at: string;
}

export const MAX_MOBILE_IDEA_TITLE_LENGTH = 200;
export const MAX_MOBILE_IDEA_CONTENT_LENGTH = 50_000;

const IDEA_COLUMNS = 'id, title, current_content_md, updated_at';

export interface IdeaListOptions {
  limit?: number;
  offset?: number;
  search?: string;
}

function resolveListWindow(options: IdeaListOptions | undefined, defaultLimit: number) {
  const rawLimit = options?.limit ?? defaultLimit;
  const rawOffset = options?.offset ?? 0;
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.floor(rawLimit), 1), 100) : defaultLimit;
  const offset = Number.isFinite(rawOffset) ? Math.max(Math.floor(rawOffset), 0) : 0;
  const search = (options?.search ?? '').replace(/\s+/g, ' ').trim().slice(0, 100);
  return { limit, offset, search };
}

export async function listIdeas(
  supabase: SupabaseClient,
  userId: string,
  options?: IdeaListOptions,
): Promise<MobileIdeaRow[]> {
  const { limit, offset, search } = resolveListWindow(options, 50);
  let request = supabase
    .from('mind_nodes')
    .select(IDEA_COLUMNS)
    .eq('created_by', userId)
    .eq('is_vault', false);

  if (search) {
    request = request.textSearch('search_vector', search, {
      type: 'websearch',
      config: 'simple',
    });
  }

  const { data, error } = await request
    .order('updated_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw error;
  }

  return (data ?? []) as MobileIdeaRow[];
}

export async function listVaultIdeas(
  supabase: SupabaseClient,
  userId: string,
  options?: IdeaListOptions,
): Promise<MobileIdeaRow[]> {
  const { limit, offset, search } = resolveListWindow(options, 100);
  let request = supabase
    .from('mind_nodes')
    .select(IDEA_COLUMNS)
    .eq('created_by', userId)
    .eq('is_vault', true);

  if (search) {
    request = request.textSearch('search_vector', search, {
      type: 'websearch',
      config: 'simple',
    });
  }

  const { data, error } = await request
    .order('updated_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw error;
  }

  return (data ?? []) as MobileIdeaRow[];
}

export async function getIdeaAccess(
  supabase: SupabaseClient,
  ideaId: string,
): Promise<MobileIdeaAccess | null> {
  const { data, error } = await supabase
    .from('mind_nodes')
    .select('id, is_vault')
    .eq('id', ideaId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as MobileIdeaAccess | null) ?? null;
}

export async function getIdea(
  supabase: SupabaseClient,
  ideaId: string,
): Promise<MobileIdeaDetail | null> {
  const { data, error } = await supabase
    .from('mind_nodes')
    .select(`${IDEA_COLUMNS}, workspace_id, active_branch_id, is_vault, allow_ai_processing`)
    .eq('id', ideaId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as MobileIdeaDetail | null) ?? null;
}

export async function listVersions(
  supabase: SupabaseClient,
  nodeId: string,
): Promise<MobileVersionRow[]> {
  const { data, error } = await supabase
    .from('node_versions')
    .select('id, version_number, author_kind, change_summary, created_at')
    .eq('node_id', nodeId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    throw error;
  }

  return (data ?? []) as MobileVersionRow[];
}

export async function listTimeline(
  supabase: SupabaseClient,
  nodeId: string,
): Promise<MobileTimelineEntry[]> {
  const { data, error } = await supabase
    .from('timeline_entries')
    .select(
      'id, entry_type, body_md, transcript_text, ocr_text, extracted_text, structured_payload, created_at',
    )
    .eq('node_id', nodeId)
    .order('created_at', { ascending: true })
    .limit(200);

  if (error) {
    throw error;
  }

  return (data ?? []) as MobileTimelineEntry[];
}

const ATTACHMENT_BUCKETS = [
  'audio-notes',
  'visual-captures',
  'video-captures',
  'article-snapshots',
  'documents',
];
const ATTACHMENT_URL_TTL_SECONDS = 60 * 60;

export async function listIdeaAttachments(
  supabase: SupabaseClient,
  nodeId: string,
  fallbackName: string,
): Promise<MobileAttachment[]> {
  const { data, error } = await supabase
    .from('attachments')
    .select(
      'id, timeline_entry_id, bucket_id, storage_path, mime_type, file_size_bytes, duration_seconds, width_px, height_px, original_file_name, page_count, created_at',
    )
    .eq('node_id', nodeId)
    .in('bucket_id', ATTACHMENT_BUCKETS)
    .order('created_at', { ascending: true })
    .limit(100);

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as MobileAttachmentRow[];
  const signedUrls = await resolveSignedUrls(
    rows.map((row) => ({ bucketId: row.bucket_id, storagePath: row.storage_path })),
    async (bucketId, paths) => {
      const { data: signedRows } = await supabase.storage
        .from(bucketId)
        .createSignedUrls(paths, ATTACHMENT_URL_TTL_SECONDS);
      return (signedRows ?? []) as SignedUrlItem[];
    },
  );

  return rows.map((row) =>
    buildMobileAttachment(
      row,
      row.bucket_id && row.storage_path
        ? signedUrls.get(signedUrlKey(row.bucket_id, row.storage_path)) ?? null
        : null,
      fallbackName,
    ),
  );
}

export async function listTimelineRevisions(
  supabase: SupabaseClient,
  nodeId: string,
): Promise<MobileTimelineRevision[]> {
  const { data, error } = await supabase
    .from('timeline_entry_revisions')
    .select('id, timeline_entry_id, corrected_text, created_at')
    .eq('node_id', nodeId)
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    throw error;
  }

  return (data ?? []) as MobileTimelineRevision[];
}

export async function addTimelineRevision(
  supabase: SupabaseClient,
  input: {
    workspaceId: string;
    nodeId: string;
    timelineEntryId: string;
    userId: string;
    correctedText: string;
  },
): Promise<void> {
  const correctedText = input.correctedText.trim();
  if (!correctedText) {
    throw new Error('EMPTY_REVISION');
  }

  const { error } = await supabase.from('timeline_entry_revisions').insert({
    workspace_id: input.workspaceId,
    node_id: input.nodeId,
    timeline_entry_id: input.timelineEntryId,
    created_by: input.userId,
    corrected_text: correctedText,
  });

  if (error) {
    throw error;
  }
}

export type IdeaDocumentValidation =
  | { ok: true; title: string; content: string }
  | { ok: false; code: 'TITLE_TOO_LONG' | 'EMPTY_CONTENT' | 'CONTENT_TOO_LONG' };

export function validateIdeaDocumentInput(
  rawTitle: string,
  rawContent: string,
): IdeaDocumentValidation {
  const title = rawTitle.trim();
  const content = rawContent.trim();

  if (title.length > MAX_MOBILE_IDEA_TITLE_LENGTH) {
    return { ok: false, code: 'TITLE_TOO_LONG' };
  }

  if (!content) {
    return { ok: false, code: 'EMPTY_CONTENT' };
  }

  if (content.length > MAX_MOBILE_IDEA_CONTENT_LENGTH) {
    return { ok: false, code: 'CONTENT_TOO_LONG' };
  }

  return { ok: true, title, content };
}

export async function updateIdeaDocument(
  supabase: SupabaseClient,
  nodeId: string,
  title: string,
  content: string,
): Promise<void> {
  const validation = validateIdeaDocumentInput(title, content);

  if (!validation.ok) {
    throw new Error(validation.code);
  }

  const { error } = await supabase.rpc('commit_node_version', {
    p_node_id: nodeId,
    p_title: validation.title,
    p_content_md: validation.content,
  });

  if (error) {
    throw error;
  }
}

export async function deleteIdea(
  supabase: SupabaseClient,
  nodeId: string,
): Promise<void> {
  const { data: attachments, error: attachmentError } = await supabase
    .from('attachments')
    .select('bucket_id, storage_path')
    .eq('node_id', nodeId);

  if (attachmentError) {
    throw attachmentError;
  }

  const byBucket = new Map<string, string[]>();
  for (const attachment of attachments ?? []) {
    const bucket = attachment.bucket_id as string;
    const path = attachment.storage_path as string;
    if (!bucket || !path) {
      continue;
    }
    byBucket.set(bucket, [...(byBucket.get(bucket) ?? []), path]);
  }

  for (const [bucket, paths] of byBucket) {
    if (paths.length === 0) {
      continue;
    }
    const { error: removeError } = await supabase.storage.from(bucket).remove(paths);
    if (removeError) {
      throw removeError;
    }
  }

  const { error: deleteError } = await supabase
    .from('mind_nodes')
    .delete()
    .eq('id', nodeId);

  if (deleteError) {
    throw deleteError;
  }
}

export async function getHeadVersionId(
  supabase: SupabaseClient,
  activeBranchId: string | null,
): Promise<string | null> {
  if (!activeBranchId) {
    return null;
  }

  const { data, error } = await supabase
    .from('node_branches')
    .select('head_version_id')
    .eq('id', activeBranchId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data?.head_version_id as string | null) ?? null;
}

export async function rollbackVersion(
  supabase: SupabaseClient,
  versionId: string,
): Promise<void> {
  const { error } = await supabase.rpc('rollback_node_version', {
    p_version_id: versionId,
  });

  if (error) {
    throw error;
  }
}

export function ideaDisplayTitle(idea: MobileIdeaRow, fallback: string): string {
  const title = idea.title.trim();
  if (title) {
    return title;
  }

  const firstLine = idea.current_content_md.split(/\r?\n/, 1)[0]?.trim() ?? '';
  return firstLine || fallback;
}

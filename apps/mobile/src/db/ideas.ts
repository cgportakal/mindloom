import type { SupabaseClient } from '@supabase/supabase-js';

export interface MobileIdeaRow {
  id: string;
  title: string;
  current_content_md: string;
  updated_at: string;
}

export interface MobileIdeaDetail extends MobileIdeaRow {
  active_branch_id: string | null;
}

export interface MobileVersionRow {
  id: string;
  version_number: number;
  author_kind: string;
  change_summary: string | null;
  created_at: string;
}

const IDEA_COLUMNS = 'id, title, current_content_md, updated_at';

export async function listIdeas(
  supabase: SupabaseClient,
  userId: string,
): Promise<MobileIdeaRow[]> {
  const { data, error } = await supabase
    .from('mind_nodes')
    .select(IDEA_COLUMNS)
    .eq('created_by', userId)
    .order('updated_at', { ascending: false })
    .limit(50);

  if (error) {
    throw error;
  }

  return (data ?? []) as MobileIdeaRow[];
}

export async function getIdea(
  supabase: SupabaseClient,
  ideaId: string,
): Promise<MobileIdeaDetail | null> {
  const { data, error } = await supabase
    .from('mind_nodes')
    .select(`${IDEA_COLUMNS}, active_branch_id`)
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

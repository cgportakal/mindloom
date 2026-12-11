'use server';

import { revalidatePath } from 'next/cache';
import { isUuid } from '../../../lib/ideas';
import {
  mergeThreeWay,
  mergeTitles,
  resolveMerge,
  type MergeChoice,
} from '../../../lib/merge';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export type MergeActionErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'SOURCE_NOT_ACTIVE'
  | 'SAME_BRANCH'
  | 'CONFLICT_CHOICE_REQUIRED'
  | 'MERGE_FAILED';

export interface MergeActionState {
  status: 'idle' | 'success' | 'error';
  code?: MergeActionErrorCode;
}

interface VersionSnapshotRow {
  title_snapshot: string;
  content_md_snapshot: string;
}

export async function mergeIdeaBranch(
  _previousState: MergeActionState,
  formData: FormData,
): Promise<MergeActionState> {
  const ideaId = formData.get('ideaId');
  const sourceBranchId = formData.get('sourceBranchId');

  if (
    typeof ideaId !== 'string' ||
    !isUuid(ideaId) ||
    typeof sourceBranchId !== 'string' ||
    !isUuid(sourceBranchId)
  ) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: ideaData } = await supabase
    .from('mind_nodes')
    .select('id, active_branch_id')
    .eq('id', ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!ideaData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const idea = ideaData as { id: string; active_branch_id: string | null };

  const { data: sourceData } = await supabase
    .from('node_branches')
    .select('id, node_id, status, forked_from_version_id, head_version_id, display_title')
    .eq('id', sourceBranchId)
    .eq('node_id', ideaId)
    .maybeSingle();

  if (!sourceData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const source = sourceData as {
    id: string;
    node_id: string;
    status: string;
    forked_from_version_id: string | null;
    head_version_id: string | null;
    display_title: string;
  };

  if (source.status !== 'active') {
    return { status: 'error', code: 'SOURCE_NOT_ACTIVE' };
  }

  if (!idea.active_branch_id || idea.active_branch_id === source.id) {
    return { status: 'error', code: 'SAME_BRANCH' };
  }

  if (!source.forked_from_version_id || !source.head_version_id) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const { data: targetBranchData } = await supabase
    .from('node_branches')
    .select('head_version_id')
    .eq('id', idea.active_branch_id)
    .maybeSingle();

  const targetHeadId = (targetBranchData?.head_version_id as string | null) ?? null;

  if (!targetHeadId) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const versionIds = [source.forked_from_version_id, source.head_version_id, targetHeadId];
  const { data: versionData } = await supabase
    .from('node_versions')
    .select('id, title_snapshot, content_md_snapshot')
    .in('id', versionIds);

  const versions = new Map(
    ((versionData ?? []) as Array<VersionSnapshotRow & { id: string }>).map((version) => [
      version.id,
      version,
    ]),
  );

  const base = versions.get(source.forked_from_version_id);
  const theirs = versions.get(source.head_version_id);
  const ours = versions.get(targetHeadId);

  if (!base || !theirs || !ours) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const merge = mergeThreeWay(base.content_md_snapshot, ours.content_md_snapshot, theirs.content_md_snapshot);
  const choices: Record<number, MergeChoice> = {};

  for (const conflict of merge.conflicts) {
    const rawChoice = formData.get(`conflict-${conflict.index}`);

    if (rawChoice !== 'ours' && rawChoice !== 'theirs') {
      return { status: 'error', code: 'CONFLICT_CHOICE_REQUIRED' };
    }

    choices[conflict.index] = rawChoice;
  }

  const mergedContent = resolveMerge(merge, choices);
  const mergedTitle = mergeTitles(
    base.title_snapshot,
    ours.title_snapshot,
    theirs.title_snapshot,
  );

  const { error } = await supabase.rpc('complete_branch_merge', {
    p_source_branch_id: source.id,
    p_merged_title: mergedTitle,
    p_merged_content_md: mergedContent,
  });

  if (error) {
    if (error.message === 'SOURCE_NOT_ACTIVE') {
      return { status: 'error', code: 'SOURCE_NOT_ACTIVE' };
    }

    if (error.message === 'SAME_BRANCH') {
      return { status: 'error', code: 'SAME_BRANCH' };
    }

    if (error.message === 'UNAUTHENTICATED') {
      return { status: 'error', code: 'UNAUTHENTICATED' };
    }

    if (error.message === 'BRANCH_NOT_FOUND' || error.message === 'NODE_NOT_FOUND') {
      return { status: 'error', code: 'NOT_FOUND' };
    }

    return { status: 'error', code: 'MERGE_FAILED' };
  }

  revalidatePath('/');
  revalidatePath(`/ideas/${ideaId}`);

  return { status: 'success' };
}

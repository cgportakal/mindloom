'use server';

import { revalidatePath } from 'next/cache';
import { validateBranchInput } from '../../../lib/branch';
import { isUuid } from '../../../lib/ideas';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export type BranchActionErrorCode =
  | 'INVALID_REQUEST'
  | 'INVALID_NAME'
  | 'NAME_TOO_LONG'
  | 'INVALID_TITLE'
  | 'TITLE_TOO_LONG'
  | 'HYPOTHESIS_TOO_LONG'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'NAME_TAKEN'
  | 'BRANCH_INACTIVE'
  | 'ACTION_FAILED';

export interface BranchActionState {
  status: 'idle' | 'success' | 'error';
  code?: BranchActionErrorCode;
}

export async function forkIdeaBranch(
  _previousState: BranchActionState,
  formData: FormData,
): Promise<BranchActionState> {
  const ideaId = formData.get('ideaId');
  const fromVersionId = formData.get('fromVersionId');

  if (typeof ideaId !== 'string' || !isUuid(ideaId)) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  if (typeof fromVersionId !== 'string' || !isUuid(fromVersionId)) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const validation = validateBranchInput(
    formData.get('name'),
    formData.get('displayTitle'),
    formData.get('hypothesis'),
  );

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

  const { error } = await supabase.rpc('fork_node_branch', {
    p_node_id: ideaId,
    p_from_version_id: fromVersionId,
    p_name: validation.name,
    p_display_title: validation.title,
    p_hypothesis_note: validation.hypothesis,
  });

  if (error) {
    if (error.message === 'BRANCH_NAME_TAKEN') {
      return { status: 'error', code: 'NAME_TAKEN' };
    }

    if (error.message === 'VERSION_NOT_FOUND' || error.message === 'NODE_NOT_FOUND') {
      return { status: 'error', code: 'NOT_FOUND' };
    }

    if (error.message === 'UNAUTHENTICATED') {
      return { status: 'error', code: 'UNAUTHENTICATED' };
    }

    return { status: 'error', code: 'ACTION_FAILED' };
  }

  revalidatePath('/');
  revalidatePath(`/ideas/${ideaId}`);

  return { status: 'success' };
}

export async function switchIdeaBranch(
  _previousState: BranchActionState,
  formData: FormData,
): Promise<BranchActionState> {
  const ideaId = formData.get('ideaId');
  const branchId = formData.get('branchId');

  if (
    typeof ideaId !== 'string' ||
    !isUuid(ideaId) ||
    typeof branchId !== 'string' ||
    !isUuid(branchId)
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

  const { data: branchData } = await supabase
    .from('node_branches')
    .select('id, node_id')
    .eq('id', branchId)
    .eq('node_id', ideaId)
    .maybeSingle();

  if (!branchData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const { error } = await supabase.rpc('switch_node_branch', {
    p_branch_id: branchId,
  });

  if (error) {
    if (error.message === 'BRANCH_INACTIVE') {
      return { status: 'error', code: 'BRANCH_INACTIVE' };
    }

    if (error.message === 'BRANCH_NOT_FOUND' || error.message === 'NODE_NOT_FOUND') {
      return { status: 'error', code: 'NOT_FOUND' };
    }

    if (error.message === 'UNAUTHENTICATED') {
      return { status: 'error', code: 'UNAUTHENTICATED' };
    }

    return { status: 'error', code: 'ACTION_FAILED' };
  }

  revalidatePath('/');
  revalidatePath(`/ideas/${ideaId}`);

  return { status: 'success' };
}

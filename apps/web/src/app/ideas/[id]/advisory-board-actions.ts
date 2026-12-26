'use server';

import { revalidatePath } from 'next/cache';
import type {
  AdvisoryBoardActionResult,
  CreatePivotBranchInput,
  CreatePivotBranchResult,
} from '../../../lib/advisory-board-action-types';
import {
  createAdvisoryPivotBranchForUser,
  runAdvisoryBoardForUser,
} from '../../../lib/advisory-board-service';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export async function runAdvisoryBoardAction(input: {
  ideaId: string;
  locale: 'tr' | 'en';
}): Promise<AdvisoryBoardActionResult> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const result = await runAdvisoryBoardForUser(supabase, user.id, input);
  if (result.status === 'success') {
    revalidatePath(`/ideas/${input.ideaId}`);
  }
  return result;
}

export async function createAdvisoryPivotBranchAction(
  input: CreatePivotBranchInput,
): Promise<CreatePivotBranchResult> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const result = await createAdvisoryPivotBranchForUser(supabase, user.id, input);
  if (result.status === 'success') {
    revalidatePath('/');
    revalidatePath(`/ideas/${input.ideaId}`);
  }
  return result;
}

'use server';

import { revalidatePath } from 'next/cache';
import type {
  ImportActionPlanInput,
  ImportActionPlanResult,
  RunActionPlanResult,
} from '../../../lib/action-plan-action-types';
import {
  importActionPlanForUser,
  runActionPlanForUser,
} from '../../../lib/action-plan-service';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export async function runActionPlanAction(input: {
  ideaId: string;
  locale: 'tr' | 'en';
}): Promise<RunActionPlanResult> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const result = await runActionPlanForUser(supabase, user.id, input);
  if (result.status === 'success') {
    revalidatePath(`/ideas/${input.ideaId}`);
  }
  return result;
}

export async function importActionPlanToProjectTasks(
  input: ImportActionPlanInput,
): Promise<ImportActionPlanResult> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const result = await importActionPlanForUser(supabase, user.id, input);
  if (result.status === 'success') {
    revalidatePath('/');
    revalidatePath(`/ideas/${input.ideaId}`);
  }
  return result;
}

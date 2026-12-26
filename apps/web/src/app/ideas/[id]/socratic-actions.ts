'use server';

import { revalidatePath } from 'next/cache';
import {
  startSocraticSessionForUser,
  submitSocraticAnswerForUser,
} from '../../../lib/socratic-service';
import type {
  StartSocraticSessionState,
  SubmitSocraticAnswerInput,
  SubmitSocraticAnswerState,
} from '../../../lib/socratic-action-types';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export async function startSocraticSession(
  ideaId: string,
  locale: 'tr' | 'en',
): Promise<StartSocraticSessionState> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const result = await startSocraticSessionForUser(supabase, user.id, ideaId, locale);
  if (result.status === 'success') {
    revalidatePath(`/ideas/${ideaId}`);
  }
  return result;
}

export async function submitSocraticAnswer(
  input: SubmitSocraticAnswerInput,
): Promise<SubmitSocraticAnswerState> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const result = await submitSocraticAnswerForUser(supabase, user.id, input);
  if (result.status === 'success') {
    revalidatePath(`/ideas/${input.ideaId}`);
    revalidatePath('/');
  }
  return result;
}

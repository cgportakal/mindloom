'use server';

import { revalidatePath } from 'next/cache';
import {
  applyDocumentSynthesisForUser,
  previewDocumentSynthesisForUser,
} from '../../../lib/synthesis-service';
import type {
  ApplySynthesisInput,
  ApplySynthesisState,
  SynthesisPreviewState,
} from '../../../lib/synthesis-action-types';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export async function previewDocumentSynthesis(
  ideaId: string,
  locale: 'tr' | 'en',
): Promise<SynthesisPreviewState> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  return previewDocumentSynthesisForUser(supabase, user.id, ideaId, locale);
}

export async function applyDocumentSynthesis(
  input: ApplySynthesisInput,
): Promise<ApplySynthesisState> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const result = await applyDocumentSynthesisForUser(supabase, user.id, input);
  if (result.status === 'success') {
    revalidatePath('/');
    revalidatePath(`/ideas/${input.ideaId}`);
  }
  return result;
}

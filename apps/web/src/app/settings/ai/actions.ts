'use server';

import { revalidatePath } from 'next/cache';
import {
  BYOK_PROVIDERS,
  mapAiCredentialRpcError,
  validateByokInput,
  type AiCredentialActionResult,
  type ByokProvider,
} from '../../../lib/ai-credentials';
import { isUuid } from '../../../lib/ideas';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

/** BYOK anahtarını Vault'a yazar/günceller; düz metin istemciye dönmez. */
export async function saveAiCredential(formData: FormData): Promise<AiCredentialActionResult> {
  const rawWorkspaceId = formData.get('workspaceId');
  const workspaceId = typeof rawWorkspaceId === 'string' ? rawWorkspaceId.trim() : '';
  if (!isUuid(workspaceId)) {
    return { status: 'error', code: 'FAILED' };
  }

  const validation = validateByokInput({
    provider: formData.get('provider'),
    apiKey: formData.get('apiKey'),
    label: formData.get('label'),
    model: formData.get('model'),
  });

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

  const { error } = await supabase.rpc('save_ai_credential', {
    p_workspace_id: workspaceId,
    p_provider: validation.provider,
    p_key: validation.apiKey,
    p_label: validation.label,
    p_model: validation.model,
  });

  if (error) {
    return { status: 'error', code: mapAiCredentialRpcError(error.message) };
  }

  revalidatePath('/settings/ai');
  return { status: 'success' };
}

export async function deleteAiCredential(formData: FormData): Promise<AiCredentialActionResult> {
  const rawWorkspaceId = formData.get('workspaceId');
  const workspaceId = typeof rawWorkspaceId === 'string' ? rawWorkspaceId.trim() : '';
  if (!isUuid(workspaceId)) {
    return { status: 'error', code: 'FAILED' };
  }

  const rawProvider = formData.get('provider');
  const provider = typeof rawProvider === 'string' ? rawProvider.trim().toLowerCase() : '';
  if (!BYOK_PROVIDERS.includes(provider as ByokProvider)) {
    return { status: 'error', code: 'INVALID_PROVIDER' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { error } = await supabase.rpc('delete_ai_credential', {
    p_workspace_id: workspaceId,
    p_provider: provider,
  });
  if (error) {
    return { status: 'error', code: mapAiCredentialRpcError(error.message) };
  }

  revalidatePath('/settings/ai');
  return { status: 'success' };
}

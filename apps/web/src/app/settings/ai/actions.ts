'use server';

import { revalidatePath } from 'next/cache';
import { validateByokInput } from '../../../lib/ai-credentials';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

/** BYOK anahtarını Vault'a yazar/günceller; düz metin istemciye dönmez. */
export async function saveAiCredential(formData: FormData): Promise<void> {
  const validation = validateByokInput({
    provider: formData.get('provider'),
    apiKey: formData.get('apiKey'),
    label: formData.get('label'),
    model: formData.get('model'),
  });

  if (!validation.ok) {
    return;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  await supabase.rpc('save_ai_credential', {
    p_provider: validation.provider,
    p_key: validation.apiKey,
    p_label: validation.label,
    p_model: validation.model,
  });

  revalidatePath('/settings/ai');
}

export async function deleteAiCredential(formData: FormData): Promise<void> {
  const provider = formData.get('provider');
  if (typeof provider !== 'string' || provider.trim().length === 0) {
    return;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  await supabase.rpc('delete_ai_credential', { p_provider: provider.trim().toLowerCase() });
  revalidatePath('/settings/ai');
}

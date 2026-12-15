import type { SupabaseClient } from '@supabase/supabase-js';

export async function hasVaultPin(supabase: SupabaseClient): Promise<boolean> {
  const { data, error } = await supabase.rpc('has_vault_pin');
  if (error) {
    throw error;
  }
  return data === true;
}

export async function verifyVaultPin(
  supabase: SupabaseClient,
  pin: string,
): Promise<boolean> {
  const { data, error } = await supabase.rpc('verify_vault_pin', { p_pin: pin });
  if (error) {
    throw error;
  }
  return data === true;
}

export async function setVaultPin(
  supabase: SupabaseClient,
  pin: string,
): Promise<void> {
  const { error } = await supabase.rpc('set_vault_pin', {
    p_pin: pin,
    p_current_pin: null,
  });
  if (error) {
    throw error;
  }
}

export async function setIdeaVaultFlag(
  supabase: SupabaseClient,
  nodeId: string,
  vault: boolean,
): Promise<void> {
  if (vault) {
    const hasPin = await hasVaultPin(supabase);
    if (!hasPin) {
      throw new Error('VAULT_PIN_REQUIRED');
    }
  }

  const { data, error } = await supabase
    .from('mind_nodes')
    .update(vault ? { is_vault: true, allow_ai_processing: false } : { is_vault: false })
    .eq('id', nodeId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('IDEA_NOT_FOUND');
  }
}

'use server';

import { revalidatePath } from 'next/cache';
import { isUuid } from '../../lib/ideas';
import {
  getVaultUnlockSecret,
  validateVaultPinSetup,
  isValidVaultPin,
} from '../../lib/vault';
import type {
  SetIdeaVaultResult,
  VaultActionResult,
} from '../../lib/vault-action-types';
import {
  clearVaultUnlockedCookie,
  isVaultUnlocked,
  setVaultUnlockedCookie,
} from '../../lib/vault-server';
import { createSupabaseServerClient } from '../../lib/supabase/server';

function mapRpcError(message: string | undefined): VaultActionResult {
  if (message?.includes('INVALID_VAULT_PIN_FORMAT')) {
    return { status: 'error', code: 'PIN_FORMAT' };
  }
  if (message?.includes('VAULT_PIN_LOCKED')) {
    return { status: 'error', code: 'INVALID_PIN' };
  }
  return { status: 'error', code: 'FAILED' };
}

export async function setupVaultPinAction(input: {
  pin: string;
  confirmPin: string;
}): Promise<VaultActionResult> {
  if (
    !input ||
    typeof input.pin !== 'string' ||
    typeof input.confirmPin !== 'string'
  ) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const validation = validateVaultPinSetup(input.pin, input.confirmPin);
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
  if (!getVaultUnlockSecret(process.env)) {
    return { status: 'error', code: 'CONFIG_MISSING' };
  }

  const { error } = await supabase.rpc('set_vault_pin', {
    p_pin: input.pin,
    p_current_pin: null,
  });
  if (error) {
    return mapRpcError(error.message);
  }

  const cookieSet = await setVaultUnlockedCookie(user.id);
  if (!cookieSet) {
    return { status: 'error', code: 'FAILED' };
  }

  revalidatePath('/');
  revalidatePath('/vault');
  return { status: 'success' };
}

export async function unlockVaultAction(input: {
  pin: string;
}): Promise<VaultActionResult> {
  if (!input || typeof input.pin !== 'string') {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }
  if (!isValidVaultPin(input.pin)) {
    return { status: 'error', code: 'PIN_FORMAT' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }
  if (!getVaultUnlockSecret(process.env)) {
    return { status: 'error', code: 'CONFIG_MISSING' };
  }

  const { data, error } = await supabase.rpc('verify_vault_pin', {
    p_pin: input.pin,
  });
  if (error) {
    return { status: 'error', code: 'FAILED' };
  }
  if (data !== true) {
    return { status: 'error', code: 'INVALID_PIN' };
  }

  const cookieSet = await setVaultUnlockedCookie(user.id);
  if (!cookieSet) {
    return { status: 'error', code: 'FAILED' };
  }

  revalidatePath('/');
  revalidatePath('/vault');
  return { status: 'success' };
}

export async function lockVaultAction(): Promise<void> {
  await clearVaultUnlockedCookie();
  revalidatePath('/');
  revalidatePath('/vault');
}

export async function setIdeaVaultAction(input: {
  ideaId: string;
  vault: boolean;
}): Promise<SetIdeaVaultResult> {
  if (
    !input ||
    typeof input.ideaId !== 'string' ||
    typeof input.vault !== 'boolean' ||
    !isUuid(input.ideaId)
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

  const { data: nodeData } = await supabase
    .from('mind_nodes')
    .select('id, is_vault')
    .eq('id', input.ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }
  const node = nodeData as { id: string; is_vault: boolean };

  if (input.vault) {
    const { data: hasPinData, error: pinError } = await supabase.rpc('has_vault_pin');
    if (pinError) {
      return { status: 'error', code: 'FAILED' };
    }
    if (hasPinData !== true) {
      return { status: 'error', code: 'PIN_REQUIRED' };
    }

    const { error: updateError } = await supabase
      .from('mind_nodes')
      .update({ is_vault: true, allow_ai_processing: false })
      .eq('id', node.id)
      .eq('created_by', user.id);
    if (updateError) {
      return { status: 'error', code: 'FAILED' };
    }
  } else {
    if (node.is_vault && !(await isVaultUnlocked(user.id))) {
      return { status: 'error', code: 'VAULT_LOCKED' };
    }

    const { error: updateError } = await supabase
      .from('mind_nodes')
      .update({ is_vault: false })
      .eq('id', node.id)
      .eq('created_by', user.id);
    if (updateError) {
      return { status: 'error', code: 'FAILED' };
    }
  }

  revalidatePath('/');
  revalidatePath('/vault');
  revalidatePath(`/ideas/${node.id}`);
  return { status: 'success' };
}

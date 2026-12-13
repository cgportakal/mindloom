'use server';

import { revalidatePath } from 'next/cache';
import {
  generateLinkCode,
  hashLinkCode,
  linkCodeExpiry,
} from '../../../lib/channel-link';
import { createSupabaseAdminClient } from '../../../lib/supabase/admin';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export interface LinkCodeState {
  status: 'idle' | 'success' | 'error';
  code?: string;
  expiresAt?: string;
  error?: 'UNAUTHENTICATED' | 'SECRET_MISSING' | 'WORKSPACE_MISSING' | 'INSERT_FAILED';
}

export async function createChannelLinkCode(
  _previous: LinkCodeState,
  formData: FormData,
): Promise<LinkCodeState> {
  const channel = formData.get('channel') === 'whatsapp' ? 'whatsapp' : 'telegram';
  const secret = process.env.CHANNEL_LINK_SECRET?.trim();

  if (!secret) {
    return { status: 'error', error: 'SECRET_MISSING' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', error: 'UNAUTHENTICATED' };
  }

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .limit(1)
    .maybeSingle();

  if (!workspace) {
    return { status: 'error', error: 'WORKSPACE_MISSING' };
  }

  const admin = createSupabaseAdminClient();

  // Aynı kanal için açık kod varsa yenisiyle değiştir.
  await admin
    .from('external_identity_link_challenges')
    .delete()
    .eq('workspace_id', workspace.id)
    .eq('channel', channel)
    .is('consumed_at', null);

  const code = generateLinkCode();
  const expiresAt = linkCodeExpiry();

  const { error } = await admin.from('external_identity_link_challenges').insert({
    workspace_id: workspace.id,
    user_id: user.id,
    channel,
    external_user_id: '',
    challenge_code_hash: hashLinkCode(secret, code),
    expires_at: expiresAt.toISOString(),
  });

  if (error) {
    return { status: 'error', error: 'INSERT_FAILED' };
  }

  revalidatePath('/settings/channels');

  return { status: 'success', code, expiresAt: expiresAt.toISOString() };
}

export async function unlinkChannel(formData: FormData): Promise<void> {
  const channel = formData.get('channel');
  if (channel !== 'telegram' && channel !== 'whatsapp') {
    return;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  const admin = createSupabaseAdminClient();
  await admin.from('external_identities').delete().eq('user_id', user.id).eq('channel', channel);
  revalidatePath('/settings/channels');
}

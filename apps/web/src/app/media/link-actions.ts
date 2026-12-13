'use server';

import { revalidatePath } from 'next/cache';
import { parseMediaLink, type MediaLinkActionState, type MediaLinkInfo } from '../../lib/media-embed';
import { createSupabaseServerClient } from '../../lib/supabase/server';

interface CreatedNode {
  id: string;
}

const WRITE_ROLES = new Set(['owner', 'admin', 'editor']);

const CATALOG_SOURCE: Record<MediaLinkInfo['provider'], string> = {
  youtube: 'youtube',
  spotify: 'spotify',
  audio: 'web',
};

export async function addMediaLink(
  _previousState: MediaLinkActionState,
  formData: FormData,
): Promise<MediaLinkActionState> {
  const parsed = parseMediaLink(formData.get('url'));
  if (!parsed.ok) {
    return { status: 'error', code: parsed.code };
  }

  const media = parsed.value;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: memberships } = await supabase
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', user.id)
    .in('role', ['owner', 'admin', 'editor'])
    .order('created_at', { ascending: true })
    .limit(1);

  const membership = memberships?.[0] ?? null;
  if (!membership || !WRITE_ROLES.has((membership as { role: string }).role)) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const workspaceId = (membership as { workspace_id: string }).workspace_id;

  const { data: insertedNode, error: nodeError } = await supabase
    .from('mind_nodes')
    .insert({
      workspace_id: workspaceId,
      created_by: user.id,
      client_mutation_id: crypto.randomUUID(),
      node_type: 'media_item',
      capture_source: 'web_studio',
      title: media.title,
      current_content_md: '',
    })
    .select('id')
    .single();

  if (nodeError || !insertedNode) {
    return { status: 'error', code: 'INSERT_FAILED' };
  }

  const node = insertedNode as CreatedNode;

  const { error: mediaError } = await supabase.from('media_items').insert({
    node_id: node.id,
    workspace_id: workspaceId,
    media_subtype: media.subtype,
    consumption_status: 'queued',
    source_url: media.embedUrl ?? media.streamUrl,
    external_catalog_source: CATALOG_SOURCE[media.provider],
    external_catalog_id: media.externalId,
    playable_stream_url: media.streamUrl,
    watch_or_listen_providers: media.embedUrl ? [{ provider: media.provider, embed_url: media.embedUrl }] : [],
    progress_percent: 0,
    last_position_seconds: 0,
  });

  if (mediaError) {
    await supabase.from('mind_nodes').delete().eq('id', node.id);
    return { status: 'error', code: 'INSERT_FAILED' };
  }

  revalidatePath('/media');

  return { status: 'success', nodeId: node.id };
}

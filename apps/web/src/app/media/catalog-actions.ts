'use server';

import { revalidatePath } from 'next/cache';
import { sanitizeCatalogCandidate, buildCatalogQuery } from '../../lib/media-catalog';
import {
  MediaCatalogError,
  searchMediaCatalog,
} from '../../lib/media-catalog-tools';
import type {
  AddCatalogMediaResult,
  MediaCatalogSearchResult,
} from '../../lib/media-catalog-types';
import { createSupabaseServerClient } from '../../lib/supabase/server';

interface CreatedNode {
  id: string;
}

const WRITE_ROLES = new Set(['owner', 'admin', 'editor']);

function mapSearchError(error: unknown): MediaCatalogSearchResult {
  if (error instanceof MediaCatalogError) {
    if (error.code === 'INVALID_QUERY') {
      return { status: 'error', code: 'INVALID_QUERY' };
    }
    if (error.code === 'NOT_CONFIGURED') {
      return { status: 'error', code: 'PROVIDER_NOT_CONFIGURED' };
    }
    return { status: 'error', code: 'SEARCH_FAILED' };
  }
  return { status: 'error', code: 'SEARCH_FAILED' };
}

export async function searchMediaCatalogAction(input: {
  query: string;
}): Promise<MediaCatalogSearchResult> {
  if (!input || typeof input.query !== 'string') {
    return { status: 'error', code: 'INVALID_QUERY' };
  }
  const query = buildCatalogQuery(input.query);
  if (!query) {
    return { status: 'error', code: 'INVALID_QUERY' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  try {
    const result = await searchMediaCatalog({ query });
    return {
      status: 'success',
      candidates: result.candidates,
      usedStub: result.usedStub,
      mode: result.mode,
    };
  } catch (error) {
    return mapSearchError(error);
  }
}

export async function addCatalogMediaAction(input: unknown): Promise<AddCatalogMediaResult> {
  const candidate = sanitizeCatalogCandidate(input);
  if (!candidate) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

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
      title: candidate.title,
      current_content_md: candidate.summary ?? '',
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
    media_subtype: candidate.subtype,
    consumption_status: 'queued',
    source_url: candidate.sourceUrl,
    external_catalog_source: candidate.source,
    external_catalog_id: candidate.externalId,
    creator_or_author: candidate.creator,
    release_year: candidate.year,
    cover_image_url: candidate.coverUrl,
    external_rating: candidate.rating,
    summary: candidate.summary,
    watch_or_listen_providers: candidate.providers.map((provider) => ({ provider })),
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

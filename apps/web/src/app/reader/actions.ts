'use server';

import { redirect } from 'next/navigation';
import { clampProgress, type ReaderActionState } from '../../lib/reader-action';
import { isUuid } from '../../lib/ideas';
import { fetchArticle } from '../../lib/reader-fetch';
import { normalizeArticleUrl } from '../../lib/reader';
import { createSupabaseServerClient } from '../../lib/supabase/server';

interface CreatedNode {
  id: string;
}

export async function addArticleFromUrl(
  _previousState: ReaderActionState,
  formData: FormData,
): Promise<ReaderActionState> {
  const normalized = normalizeArticleUrl(formData.get('url'));
  if (!normalized.ok) {
    return {
      status: 'error',
      code: normalized.code === 'BLOCKED_HOST' ? 'BLOCKED_HOST' : 'INVALID_URL',
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: workspaces, error: workspaceError } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1);

  const workspace = workspaces?.[0] ?? null;
  if (workspaceError || !workspace) {
    return { status: 'error', code: 'WORKSPACE_NOT_FOUND' };
  }

  const fetched = await fetchArticle(normalized.url);
  if (!fetched.ok) {
    return { status: 'error', code: fetched.code };
  }

  const { article, finalUrl } = fetched;

  const { data: insertedNode, error: nodeError } = await supabase
    .from('mind_nodes')
    .insert({
      workspace_id: workspace.id,
      created_by: user.id,
      client_mutation_id: crypto.randomUUID(),
      node_type: 'media_item',
      capture_source: 'web_studio',
      title: article.title,
      current_content_md: article.excerpt,
    })
    .select('id')
    .single();

  if (nodeError || !insertedNode) {
    return { status: 'error', code: 'INSERT_FAILED' };
  }

  const node = insertedNode as CreatedNode;

  const { error: mediaError } = await supabase.from('media_items').insert({
    node_id: node.id,
    workspace_id: workspace.id,
    media_subtype: 'article',
    consumption_status: 'queued',
    source_url: finalUrl,
    external_catalog_source: 'web',
    reader_clean_markdown: article.markdown,
    estimated_duration_minutes: article.estimatedMinutes,
    progress_percent: 0,
    last_position_seconds: 0,
  });

  if (mediaError) {
    await supabase.from('mind_nodes').delete().eq('id', node.id);
    return { status: 'error', code: 'INSERT_FAILED' };
  }

  redirect(`/reader/${node.id}`);
}

export async function saveArticleProgress(nodeId: unknown, percent: unknown): Promise<void> {
  if (typeof nodeId !== 'string' || !isUuid(nodeId)) {
    return;
  }

  const progress = clampProgress(percent);
  if (progress === null) {
    return;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  const completed = progress >= 98;

  await supabase
    .from('media_items')
    .update({
      progress_percent: completed ? 100 : progress,
      consumption_status: completed ? 'completed' : progress > 0 ? 'in_progress' : 'queued',
      completed_at: completed ? new Date().toISOString() : null,
    })
    .eq('node_id', nodeId);
}

import { NextResponse, type NextRequest } from 'next/server';
import { CaptureRequestSchema } from '@mindloom/shared';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

interface CreatedNode {
  id: string;
}

export async function POST(request: NextRequest) {
  const body: unknown = await request.json();
  const parsed = CaptureRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_CAPTURE_REQUEST' }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  }

  const { data: workspace, error: workspaceError } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .maybeSingle();

  if (workspaceError || !workspace) {
    return NextResponse.json({ error: 'WORKSPACE_NOT_FOUND' }, { status: 404 });
  }

  const capture = parsed.data;
  const nodeRow = {
    workspace_id: workspace.id,
    created_by: user.id,
    client_mutation_id: capture.clientMutationId,
    node_type: 'quick_thought',
    capture_source: 'web_studio',
    title: '',
    current_content_md: capture.text,
  };

  const { data: upsertedNode, error: nodeError } = await supabase
    .from('mind_nodes')
    .upsert(nodeRow, {
      onConflict: 'workspace_id,client_mutation_id',
      ignoreDuplicates: true,
    })
    .select('id')
    .maybeSingle();

  if (nodeError) {
    return NextResponse.json({ error: 'NODE_INSERT_FAILED' }, { status: 500 });
  }

  let node: CreatedNode | null = upsertedNode ?? null;

  if (!node) {
    const { data: existingNode, error: existingNodeError } = await supabase
      .from('mind_nodes')
      .select('id')
      .eq('workspace_id', workspace.id)
      .eq('client_mutation_id', capture.clientMutationId)
      .maybeSingle();

    if (existingNodeError || !existingNode) {
      return NextResponse.json({ error: 'NODE_LOOKUP_FAILED' }, { status: 500 });
    }

    node = existingNode;
  }

  const { data: existingTimeline, error: timelineLookupError } = await supabase
    .from('timeline_entries')
    .select('id')
    .eq('node_id', node.id)
    .limit(1)
    .maybeSingle();

  if (timelineLookupError) {
    return NextResponse.json({ error: 'TIMELINE_LOOKUP_FAILED' }, { status: 500 });
  }

  if (!existingTimeline) {
    const { error: timelineError } = await supabase.from('timeline_entries').insert({
      workspace_id: workspace.id,
      node_id: node.id,
      created_by: user.id,
      entry_type: 'text_note',
      body_md: capture.text,
    });

    if (timelineError) {
      return NextResponse.json({ error: 'TIMELINE_INSERT_FAILED' }, { status: 500 });
    }
  }

  return NextResponse.json({ nodeId: node.id, status: 'saved' });
}

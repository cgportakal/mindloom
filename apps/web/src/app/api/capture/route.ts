import { after, NextResponse, type NextRequest } from 'next/server';
import { CaptureRequestSchema } from '@mindloom/shared';
import { processAiEnrichmentBatch } from '../../../lib/ai-enrichment-worker';
import { readJsonBodyWithLimit } from '../../../lib/request-body';
import { isSameOriginRequest } from '../../../lib/request-origin';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

const MAX_CAPTURE_BODY_BYTES = 64 * 1024;

interface CreatedNode {
  id: string;
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'CROSS_ORIGIN_FORBIDDEN' }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  }

  const bodyResult = await readJsonBodyWithLimit(request, MAX_CAPTURE_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.reason === 'too_large' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON' },
      { status: bodyResult.reason === 'too_large' ? 413 : 400 },
    );
  }

  const parsed = CaptureRequestSchema.safeParse(bodyResult.value);

  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_CAPTURE_REQUEST' }, { status: 400 });
  }

  const { data: workspaces, error: workspaceError } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1);

  const workspace = workspaces?.[0] ?? null;

  if (workspaceError || !workspace) {
    return NextResponse.json({ error: 'WORKSPACE_NOT_FOUND' }, { status: 404 });
  }

  const capture = parsed.data;
  const nodeRow = {
    workspace_id: workspace.id,
    created_by: user.id,
    client_mutation_id: capture.clientMutationId,
    node_type: 'quick_thought',
    capture_source: capture.captureSource,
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

  const { error: timelineError } = await supabase.from('timeline_entries').upsert(
    {
      workspace_id: workspace.id,
      node_id: node.id,
      created_by: user.id,
      client_mutation_id: capture.clientMutationId,
      entry_type: 'text_note',
      body_md: capture.text,
      structured_payload: capture.capturedAt
        ? { captured_at: capture.capturedAt }
        : {},
    },
    {
      onConflict: 'node_id,client_mutation_id',
      ignoreDuplicates: true,
    },
  );

  if (timelineError) {
    return NextResponse.json({ error: 'TIMELINE_INSERT_FAILED' }, { status: 500 });
  }

  // FR-AI-01: drain the enrichment queue after the capture is persisted so the
  // response is never blocked by an AI provider call.
  after(async () => {
    try {
      await processAiEnrichmentBatch();
    } catch {
      // The queue keeps the job; the next capture or worker call retries it.
    }
  });

  return NextResponse.json({ nodeId: node.id, status: 'saved' });
}

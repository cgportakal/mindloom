import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { isUuid } from '../../../lib/ideas';
import { isSameOriginRequest } from '../../../lib/request-origin';
import {
  DEFAULT_UPLOAD_TIMEOUT_MS,
  createMeteredUploadStream,
  parseContentLength,
} from '../../../lib/stream-upload';
import { createSupabaseServerClient } from '../../../lib/supabase/server';
import {
  MAX_VIDEO_UPLOAD_BYTES,
  buildVideoStoragePath,
  validateVideoUpload,
} from '../../../lib/video-upload';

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

  const nodeId = request.nextUrl.searchParams.get('nodeId');
  const fileName = (request.nextUrl.searchParams.get('fileName') ?? '').trim().slice(0, 255);
  const headerMime = (request.headers.get('content-type') ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  const declaredSize = parseContentLength(request.headers.get('content-length'));

  if (!nodeId || !isUuid(nodeId) || !fileName) {
    return NextResponse.json({ error: 'INVALID_VIDEO_REQUEST' }, { status: 400 });
  }

  const validation = validateVideoUpload({
    fileName,
    mimeType: headerMime,
    // Missing Content-Length is checked against actual streamed bytes below.
    sizeBytes: declaredSize ?? 0,
  });

  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.code },
      { status: validation.code === 'VIDEO_TOO_LARGE' ? 413 : 400 },
    );
  }

  if (declaredSize === 0) {
    return NextResponse.json({ error: 'EMPTY_VIDEO' }, { status: 400 });
  }

  if (!request.body) {
    return NextResponse.json({ error: 'EMPTY_VIDEO' }, { status: 400 });
  }

  const { data: node, error: nodeError } = await supabase
    .from('mind_nodes')
    .select('id, workspace_id')
    .eq('id', nodeId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (nodeError || !node) {
    return NextResponse.json({ error: 'NODE_NOT_FOUND' }, { status: 404 });
  }

  const clientMutationId = crypto.randomUUID();
  const storagePath = buildVideoStoragePath({
    workspaceId: node.workspace_id,
    nodeId: node.id,
    clientMutationId,
    extension: validation.extension,
  });

  const metered = createMeteredUploadStream(request.body, {
    maxBytes: MAX_VIDEO_UPLOAD_BYTES,
    timeoutMs: DEFAULT_UPLOAD_TIMEOUT_MS,
  });

  const { error: uploadError } = await supabase.storage
    .from('video-captures')
    .upload(storagePath, metered.stream, {
      contentType: validation.mimeType,
      upsert: false,
      duplex: 'half',
    });

  if (uploadError || metered.state.exceeded || metered.state.timedOut) {
    if (metered.state.exceeded) {
      return NextResponse.json({ error: 'VIDEO_TOO_LARGE' }, { status: 413 });
    }
    if (metered.state.timedOut) {
      return NextResponse.json({ error: 'VIDEO_UPLOAD_TIMEOUT' }, { status: 504 });
    }
    const { error: cleanupError } = await supabase.storage
      .from('video-captures')
      .remove([storagePath]);
    if (cleanupError) {
      // A failed cleanup must not hide the upload error response.
    }
    return NextResponse.json({ error: 'VIDEO_UPLOAD_FAILED' }, { status: 500 });
  }

  if (metered.state.bytes === 0) {
    const { error: cleanupError } = await supabase.storage
      .from('video-captures')
      .remove([storagePath]);
    if (cleanupError) {
      // Best effort cleanup of a zero-byte object.
    }
    return NextResponse.json({ error: 'EMPTY_VIDEO' }, { status: 400 });
  }

  const { data: createdData, error: createError } = await supabase.rpc(
    'create_attachment_capture',
    {
      p_workspace_id: node.workspace_id,
      p_node_id: node.id,
      p_client_mutation_id: clientMutationId,
      p_kind: 'video',
      p_body_md: '',
      p_storage_path: storagePath,
      p_mime_type: validation.mimeType,
      p_original_file_name: fileName,
      p_file_size_bytes: metered.state.bytes,
    },
  );

  const created = createdData as {
    timeline_entry_id?: string;
    attachment_id?: string;
  } | null;

  if (createError || !created?.timeline_entry_id || !created?.attachment_id) {
    const { error: cleanupError } = await supabase.storage
      .from('video-captures')
      .remove([storagePath]);
    if (cleanupError) {
      // Best effort cleanup; keep the original attachment failure response.
    }
    if (createError?.message?.includes('NODE_NOT_FOUND')) {
      return NextResponse.json({ error: 'NODE_NOT_FOUND' }, { status: 404 });
    }
    return NextResponse.json({ error: 'ATTACHMENT_INSERT_FAILED' }, { status: 500 });
  }

  revalidatePath(`/ideas/${node.id}`);

  return NextResponse.json({
    status: 'saved',
    timelineEntryId: created.timeline_entry_id,
    attachmentId: created.attachment_id,
  });
}

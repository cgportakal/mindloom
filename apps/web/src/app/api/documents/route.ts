import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import {
  buildDocumentStoragePath,
  validateDocumentUpload,
} from '../../../lib/document-upload';
import { isUuid } from '../../../lib/ideas';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

const MAX_CAPTION_LENGTH = 2000;

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'INVALID_FORM_DATA' }, { status: 400 });
  }

  const nodeId = formData.get('nodeId');
  const file = formData.get('file');
  const captionValue = formData.get('caption');

  if (typeof nodeId !== 'string' || !isUuid(nodeId) || !(file instanceof File)) {
    return NextResponse.json({ error: 'INVALID_DOCUMENT_REQUEST' }, { status: 400 });
  }

  const fileSize = file.size > 0 ? file.size : 0;
  const validation = validateDocumentUpload({
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: fileSize,
  });

  if (!validation.ok) {
    return NextResponse.json({ error: validation.code }, { status: 400 });
  }

  if (fileSize === 0) {
    return NextResponse.json({ error: 'EMPTY_DOCUMENT' }, { status: 400 });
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
  const storagePath = buildDocumentStoragePath({
    workspaceId: node.workspace_id,
    nodeId: node.id,
    clientMutationId,
    extension: validation.extension,
  });
  const bytes = new Uint8Array(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from('documents')
    .upload(storagePath, bytes, { contentType: validation.mimeType, upsert: false });

  if (uploadError) {
    return NextResponse.json({ error: 'DOCUMENT_UPLOAD_FAILED' }, { status: 500 });
  }

  const caption =
    typeof captionValue === 'string' ? captionValue.trim().slice(0, MAX_CAPTION_LENGTH) : '';

  const { data: createdData, error: createError } = await supabase.rpc(
    'create_attachment_capture',
    {
      p_workspace_id: node.workspace_id,
      p_node_id: node.id,
      p_client_mutation_id: clientMutationId,
      p_kind: 'document',
      p_body_md: caption,
      p_storage_path: storagePath,
      p_mime_type: validation.mimeType,
      p_original_file_name: file.name || '',
      p_file_size_bytes: bytes.length,
    },
  );

  const created = createdData as {
    timeline_entry_id?: string;
    attachment_id?: string;
  } | null;

  if (createError || !created?.timeline_entry_id || !created?.attachment_id) {
    await supabase.storage.from('documents').remove([storagePath]);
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

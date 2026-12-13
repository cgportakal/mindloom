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

  const { data: timeline, error: timelineError } = await supabase
    .from('timeline_entries')
    .insert({
      workspace_id: node.workspace_id,
      node_id: node.id,
      created_by: user.id,
      client_mutation_id: clientMutationId,
      entry_type: 'document_capture',
      body_md: caption,
      structured_payload: { capture_kind: 'document' },
    })
    .select('id')
    .single();

  if (timelineError || !timeline) {
    await supabase.storage.from('documents').remove([storagePath]);
    return NextResponse.json({ error: 'TIMELINE_INSERT_FAILED' }, { status: 500 });
  }

  const { data: attachment, error: attachmentError } = await supabase
    .from('attachments')
    .insert({
      workspace_id: node.workspace_id,
      node_id: node.id,
      timeline_entry_id: timeline.id,
      uploaded_by: user.id,
      bucket_id: 'documents',
      storage_path: storagePath,
      mime_type: validation.mimeType,
      original_file_name: file.name || null,
      file_size_bytes: bytes.length,
    })
    .select('id')
    .single();

  if (attachmentError || !attachment) {
    await supabase.from('timeline_entries').delete().eq('id', timeline.id);
    await supabase.storage.from('documents').remove([storagePath]);
    return NextResponse.json({ error: 'ATTACHMENT_INSERT_FAILED' }, { status: 500 });
  }

  revalidatePath(`/ideas/${node.id}`);

  return NextResponse.json({
    status: 'saved',
    timelineEntryId: timeline.id,
    attachmentId: attachment.id,
  });
}

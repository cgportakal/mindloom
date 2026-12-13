-- ============================================================================
-- Migration: 20261214000900_media_queue_original_file_name.sql
-- Açıklama : Belge işleri eski `.doc`/`.xls` gibi MIME türü belirsiz
--            dosyalarda dosya adına ihtiyaç duyar. Kuyruk mesajına
--            `original_file_name` alanı eklenir (hem trigger hem RPC).
-- ============================================================================

create or replace function private.enqueue_media_processing_job()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_allow_ai boolean;
  v_is_vault boolean;
begin
  select mn.allow_ai_processing, mn.is_vault
    into v_allow_ai, v_is_vault
  from public.mind_nodes mn
  where mn.id = new.node_id;

  if v_allow_ai is distinct from true
     or v_is_vault is distinct from false
     or (select auth.uid()) is null then
    return new;
  end if;

  perform pgmq.send(
    'media_processing',
    jsonb_build_object(
      'attachment_id', new.id,
      'workspace_id', new.workspace_id,
      'node_id', new.node_id,
      'timeline_entry_id', new.timeline_entry_id,
      'requested_by', new.uploaded_by,
      'bucket_id', new.bucket_id,
      'storage_path', new.storage_path,
      'mime_type', new.mime_type,
      'original_file_name', new.original_file_name
    ),
    0
  );

  return new;
end;
$$;

revoke execute on function private.enqueue_media_processing_job() from public, anon;
grant execute on function private.enqueue_media_processing_job() to authenticated, service_role;

create or replace function public.enqueue_media_processing(p_attachment_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_attachment public.attachments%rowtype;
  v_allow_ai boolean;
  v_is_vault boolean;
begin
  select * into v_attachment
  from public.attachments
  where id = p_attachment_id;

  if not found or v_attachment.timeline_entry_id is null then
    return;
  end if;

  select mn.allow_ai_processing, mn.is_vault
    into v_allow_ai, v_is_vault
  from public.mind_nodes mn
  where mn.id = v_attachment.node_id;

  if v_allow_ai is not true or v_is_vault is not false then
    return;
  end if;

  perform pgmq.send(
    'media_processing',
    pg_catalog.jsonb_build_object(
      'attachment_id', v_attachment.id,
      'workspace_id', v_attachment.workspace_id,
      'node_id', v_attachment.node_id,
      'timeline_entry_id', v_attachment.timeline_entry_id,
      'requested_by', v_attachment.uploaded_by,
      'bucket_id', v_attachment.bucket_id,
      'storage_path', v_attachment.storage_path,
      'mime_type', v_attachment.mime_type,
      'original_file_name', v_attachment.original_file_name
    ),
    0
  );
end;
$$;

revoke execute on function public.enqueue_media_processing(uuid) from public, anon, authenticated;
grant execute on function public.enqueue_media_processing(uuid) to service_role;

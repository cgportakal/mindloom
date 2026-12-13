-- ============================================================================
-- Migration: 20261214000700_media_processing_enqueue_rpc.sql
-- Açıklama : Servis tarafı (bot, içe aktarma) ek yüklediğinde media_processing
--            işini açıkça kuyruğa alır. Attachment trigger'ı yalnızca kullanıcı
--            oturumunda çalıştığı için service_role yazımları kuyruğa girmiyordu.
-- ============================================================================

grant insert, select, update, delete on pgmq.q_media_processing to service_role;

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
      'mime_type', v_attachment.mime_type
    ),
    0
  );
end;
$$;

revoke execute on function public.enqueue_media_processing(uuid) from public, anon, authenticated;
grant execute on function public.enqueue_media_processing(uuid) to service_role;

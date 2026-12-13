-- ============================================================================
-- Migration: 20261214000400_media_refresh_queue.sql
-- Açıklama : STT/OCR tamamlandığında düğümün YZ zenginleştirme ve embedding
--            işlerini yeniden kuyruğa alır. Ses/görsel yakalamalarında
--            `current_content_md` boş olduğu için normal tetikleyiciler
--            çalışmıyordu; medya metni yazıldıktan sonra bu fonksiyon çağrılır.
--            Kuyruğa yazma yalnızca service_role'e açıktır (invoker).
-- ============================================================================

grant execute on all functions in schema pgmq to service_role;
grant insert, select, update, delete on pgmq.q_ai_enrichment to service_role;
grant insert, select, update, delete on pgmq.q_node_embeddings to service_role;

create or replace function public.enqueue_node_processing(p_node_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_created_by uuid;
  v_allow_ai boolean;
  v_is_vault boolean;
  v_uid uuid := (select auth.uid());
begin
  if v_uid is not null and not exists (
    select 1
    from public.mind_nodes mn
    where mn.id = p_node_id and mn.created_by = v_uid
  ) then
    return;
  end if;

  select mn.workspace_id, mn.created_by, mn.allow_ai_processing, mn.is_vault
    into v_workspace_id, v_created_by, v_allow_ai, v_is_vault
  from public.mind_nodes mn
  where mn.id = p_node_id;

  if v_workspace_id is null or v_allow_ai is not true or v_is_vault is not false then
    return;
  end if;

  perform pgmq.send(
    'ai_enrichment',
    pg_catalog.jsonb_build_object(
      'workspace_id', v_workspace_id,
      'node_id', p_node_id,
      'requested_by', v_created_by
    ),
    0
  );

  perform pgmq.send(
    'node_embeddings',
    pg_catalog.jsonb_build_object(
      'workspace_id', v_workspace_id,
      'node_id', p_node_id,
      'requested_by', v_created_by
    ),
    0
  );
end;
$$;

revoke all on function public.enqueue_node_processing(uuid) from public, anon, authenticated;
grant execute on function public.enqueue_node_processing(uuid) to service_role;

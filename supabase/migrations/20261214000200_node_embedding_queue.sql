-- ============================================================================
-- Migration: 20261214000200_node_embedding_queue.sql
-- Açıklama : FR-VER-07 anlamsal zihin ağı için `node_embeddings` pgmq kuyruğu.
--            Düğüm oluşturma/güncellemede embedding işi üretilir; worker
--            `node_embeddings` tablosunu doldurup `node_links` bağlarını kurar.
-- ============================================================================

select pgmq.create('node_embeddings');

grant usage on schema pgmq to service_role;
grant select, update, delete on pgmq.q_node_embeddings to service_role;
grant select, insert on pgmq.a_node_embeddings to service_role;
grant execute on function pgmq.read(text, integer, integer, jsonb) to service_role;
grant execute on function pgmq.archive(text, bigint) to service_role;

-- Yalnızca anlamlı içerik değiştiğinde iş üret; boş taslaklar boşa maliyet
-- çıkarmasın. Gizli Kasa ve YZ opt-out düğümler hiç kuyruğa girmez.
create or replace function private.enqueue_node_embedding_job()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.allow_ai_processing
     and not new.is_vault
     and length(btrim(coalesce(new.current_content_md, ''))) > 0
     and (select auth.uid()) is not null
     and (
       tg_op = 'INSERT'
       or new.title is distinct from old.title
       or new.current_content_md is distinct from old.current_content_md
     ) then
    perform pgmq.send(
      'node_embeddings',
      pg_catalog.jsonb_build_object(
        'workspace_id', new.workspace_id,
        'node_id', new.id,
        'requested_by', new.created_by
      ),
      0
    );
  end if;
  return new;
end;
$$;

revoke execute on function private.enqueue_node_embedding_job() from public, anon;
grant execute on function private.enqueue_node_embedding_job() to authenticated, service_role;

create trigger after_mind_node_insert_enqueue_embedding
  after insert on public.mind_nodes
  for each row execute function private.enqueue_node_embedding_job();

create trigger after_mind_node_content_update_enqueue_embedding
  after update of title, current_content_md on public.mind_nodes
  for each row execute function private.enqueue_node_embedding_job();

-- Worker yardımcıları (yalnızca service_role)
create or replace function public.read_node_embedding_jobs(
  p_vt integer,
  p_qty integer
)
returns table (msg_id bigint, read_ct integer, message jsonb)
language sql
security invoker
set search_path = ''
as $$
  select r.msg_id, r.read_ct, r.message
  from pgmq.read('node_embeddings', p_vt, p_qty) as r;
$$;

create or replace function public.archive_node_embedding_job(p_msg_id bigint)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select pgmq.archive('node_embeddings', p_msg_id);
$$;

revoke all on function public.read_node_embedding_jobs(integer, integer) from public, anon, authenticated;
revoke all on function public.archive_node_embedding_job(bigint) from public, anon, authenticated;
grant execute on function public.read_node_embedding_jobs(integer, integer) to service_role;
grant execute on function public.archive_node_embedding_job(bigint) to service_role;

-- Embedding üretimi de maliyet defterine yazılır.
alter table public.ai_analyses
  drop constraint ai_analyses_analysis_type_check;

alter table public.ai_analyses
  add constraint ai_analyses_analysis_type_check
  check (analysis_type in (
    'tier1_enrichment',
    'location_market_research',
    'advisory_board_swot',
    'lean_canvas',
    'action_plan_mvp',
    'weekly_serendipity',
    'media_transcription',
    'media_ocr',
    'semantic_embedding'
  ));

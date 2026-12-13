-- ============================================================================
-- Migration: 20261214000100_media_processing_queue.sql
-- Açıklama : FR-CAP-02 (STT) ve FR-CAP-03 (OCR) için `media_processing` pgmq
--            kuyruğu, ek yüklemesinde otomatik iş üretimi, worker yardımcıları
--            ve `ai_analyses` analiz türlerinin medya işleriyle genişletilmesi.
-- ============================================================================

-- 1. Kuyruk
select pgmq.create('media_processing');

grant usage on schema pgmq to service_role;
grant select, update, delete on pgmq.q_media_processing to service_role;
grant select, insert on pgmq.a_media_processing to service_role;
grant execute on function pgmq.read(text, integer, integer, jsonb) to service_role;
grant execute on function pgmq.archive(text, bigint) to service_role;

-- 2. Ek (attachment) yüklendiğinde iş üret
-- Gizli Kasa ve YZ mahremiyet kilidi enqueue aşamasında da uygulanır; worker
-- ayrıca işi işlerken bayrakları yeniden doğrular.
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
      'mime_type', new.mime_type
    ),
    0
  );

  return new;
end;
$$;

revoke execute on function private.enqueue_media_processing_job() from public, anon;
grant execute on function private.enqueue_media_processing_job() to authenticated, service_role;

create trigger after_attachment_insert_enqueue_media_processing
  after insert on public.attachments
  for each row execute function private.enqueue_media_processing_job();

-- 3. Worker yardımcıları (yalnızca service_role)
create or replace function public.read_media_processing_jobs(
  p_vt integer,
  p_qty integer
)
returns table (msg_id bigint, read_ct integer, message jsonb)
language sql
security invoker
set search_path = ''
as $$
  select r.msg_id, r.read_ct, r.message
  from pgmq.read('media_processing', p_vt, p_qty) as r;
$$;

create or replace function public.archive_media_processing_job(p_msg_id bigint)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select pgmq.archive('media_processing', p_msg_id);
$$;

revoke all on function public.read_media_processing_jobs(integer, integer) from public, anon, authenticated;
revoke all on function public.archive_media_processing_job(bigint) from public, anon, authenticated;
grant execute on function public.read_media_processing_jobs(integer, integer) to service_role;
grant execute on function public.archive_media_processing_job(bigint) to service_role;

-- 4. Maliyet/izleme kaydı için yeni analiz türleri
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
    'media_ocr'
  ));

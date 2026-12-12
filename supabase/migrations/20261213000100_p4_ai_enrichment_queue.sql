-- ============================================================================
-- Migration: 20261213000100_p4_ai_enrichment_queue.sql
-- Açıklama : FR-AI-01 — Yakalama sonrası otomatik Katman-1 zenginleştirme için
--            pgmq tabanlı asenkron iş kuyruğu.
--
--            Akış: mind_nodes insert → tetikleyici → pgmq 'ai_enrichment'
--                  → server-side worker (service_role) → enrichCapture
--                  → ai_analyses ledger → mesaj arşivlenir.
--
--            Gizlilik: `is_vault = true` veya `allow_ai_processing = false`
--            olan düğümler kuyruğa hiç girmez; worker ikinci kez doğrular.
-- ============================================================================

create extension if not exists pgmq;

select pgmq.create('ai_enrichment');

-- 1. Kuyruk erişimi
-- `pgmq` şeması PostgREST Data API'ye kapalıdır (config.toml api.schemas).
-- Tetikleyici SECURITY DEFINER içinden `send` çağırır; okuma ve arşivleme
-- yalnızca server-side worker'ın kullandığı service_role'e açıktır.
grant usage on schema pgmq to service_role;
grant select, update, delete on pgmq.q_ai_enrichment to service_role;
grant select, insert on pgmq.a_ai_enrichment to service_role;
grant execute on function pgmq.read(text, integer, integer, jsonb) to service_role;
grant execute on function pgmq.archive(text, bigint) to service_role;

-- 2. Yakalama tetikleyicisi
-- Kuyruğa yalnızca kullanıcı oturumu açmış yakalamalar girer. Böylece
-- service-role içe aktarımları istemeden maliyetli YZ işi başlatmaz.
create or replace function private.enqueue_ai_enrichment_job()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.allow_ai_processing
     and not new.is_vault
     and (select auth.uid()) is not null then
    perform pgmq.send(
      'ai_enrichment',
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

revoke execute on function private.enqueue_ai_enrichment_job() from public, anon;
grant execute on function private.enqueue_ai_enrichment_job() to authenticated, service_role;

create trigger after_mind_node_insert_enqueue_ai_enrichment
  after insert on public.mind_nodes
  for each row execute function private.enqueue_ai_enrichment_job();

-- 3. Worker yardımcıları
-- PostgREST üzerinden yalnızca service_role çağırabilir; authenticated ve anon
-- için EXECUTE yetkisi geri alınmıştır.
create or replace function public.read_ai_enrichment_jobs(
  p_vt integer,
  p_qty integer
)
returns table (msg_id bigint, read_ct integer, message jsonb)
language sql
security invoker
set search_path = ''
as $$
  select r.msg_id, r.read_ct, r.message
  from pgmq.read('ai_enrichment', p_vt, p_qty) as r;
$$;

create or replace function public.archive_ai_enrichment_job(p_msg_id bigint)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select pgmq.archive('ai_enrichment', p_msg_id);
$$;

revoke all on function public.read_ai_enrichment_jobs(integer, integer) from public, anon, authenticated;
revoke all on function public.archive_ai_enrichment_job(bigint) from public, anon, authenticated;
grant execute on function public.read_ai_enrichment_jobs(integer, integer) to service_role;
grant execute on function public.archive_ai_enrichment_job(bigint) to service_role;

-- ============================================================================
-- Test: supabase/tests/p4_ai_enrichment_queue_test.sql
-- Açıklama:
--   FR-AI-01 otomatik zenginleştirme kuyruğu:
--   1. pgmq 'ai_enrichment' kuyruğu ve tetikleyici mevcut.
--   2. Kullanıcı yakalaması kuyruğa girer; payload düğüm/çalışma alanını taşır.
--   3. `allow_ai_processing = false` ve `is_vault = true` düğümler girmez.
--   4. Okuma/arşivleme yalnızca service_role'e açıktır; authenticated reddedilir.
--   5. Worker okuma ve arşivleme akışı mesajı arşive taşır.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(15);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  '88888888-8888-4888-8888-888888888888',
  'p4-queue-owner@mindloom.test',
  '{"full_name":"P4 Queue Owner"}'::jsonb
);

-- 1. Kuyruk altyapısı
SELECT ok(
  to_regclass('pgmq.q_ai_enrichment') IS NOT NULL,
  'pgmq ai_enrichment queue exists'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '88888888-8888-4888-8888-888888888888', 'role', 'authenticated')::text,
  true
);

-- 2. Kullanıcı yakalaması kuyruğa girer
SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
  (SELECT id FROM public.workspaces WHERE owner_id = '88888888-8888-4888-8888-888888888888' LIMIT 1),
  '88888888-8888-4888-8888-888888888888',
  'quick_thought',
  '',
  'Kadıköy’de kafe açma fikri'
);

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.q_ai_enrichment
   WHERE message->>'node_id' = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'),
  1,
  'authenticated capture enqueues one enrichment job'
);

SELECT is(
  (SELECT message->>'node_id'
   FROM pgmq.q_ai_enrichment
   WHERE message->>'node_id' = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
   LIMIT 1),
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
  'queue payload references the captured node'
);

SELECT is(
  (SELECT message->>'workspace_id'
   FROM pgmq.q_ai_enrichment
   WHERE message->>'node_id' = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
   LIMIT 1),
  (
    SELECT workspace_id::text FROM public.mind_nodes
    WHERE id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
  ),
  'queue payload references the capture workspace'
);

-- 3. Gizlilik filtreleri
INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md, allow_ai_processing
)
VALUES (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
  (SELECT id FROM public.workspaces WHERE owner_id = '88888888-8888-4888-8888-888888888888' LIMIT 1),
  '88888888-8888-4888-8888-888888888888',
  'quick_thought',
  'YZ kapalı',
  'Bu not harici YZ servisine gönderilmemeli.',
  false
);

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.q_ai_enrichment
   WHERE message->>'node_id' = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'),
  1,
  'AI opt-out capture is never enqueued'
);

INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md, is_vault
)
VALUES (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
  (SELECT id FROM public.workspaces WHERE owner_id = '88888888-8888-4888-8888-888888888888' LIMIT 1),
  '88888888-8888-4888-8888-888888888888',
  'quick_thought',
  'Vault',
  'Gizli kasa notu.',
  true
);

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.q_ai_enrichment
   WHERE message->>'node_id' = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'),
  1,
  'Vault capture is never enqueued'
);

-- 4. Yetkiler: yalnızca server-side worker
SELECT ok(
  has_function_privilege(
    'service_role',
    'public.read_ai_enrichment_jobs(integer,integer)',
    'EXECUTE'
  ),
  'service_role can execute the queue reader'
);

SELECT ok(
  NOT has_function_privilege(
    'authenticated',
    'public.read_ai_enrichment_jobs(integer,integer)',
    'EXECUTE'
  ),
  'authenticated cannot execute the queue reader'
);

SELECT ok(
  has_function_privilege(
    'service_role',
    'public.archive_ai_enrichment_job(bigint)',
    'EXECUTE'
  ),
  'service_role can archive queue messages'
);

SELECT ok(
  NOT has_function_privilege(
    'authenticated',
    'public.archive_ai_enrichment_job(bigint)',
    'EXECUTE'
  ),
  'authenticated cannot archive queue messages'
);

SELECT ok(
  NOT has_schema_privilege('authenticated', 'pgmq', 'USAGE'),
  'pgmq schema stays closed to authenticated'
);

-- 5. Worker akışı
SET LOCAL ROLE service_role;

CREATE TEMP TABLE p4_queue_read AS
SELECT *
FROM public.read_ai_enrichment_jobs(60, 5)
WHERE message->>'node_id' = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';

SELECT is(
  (SELECT count(*)::int FROM p4_queue_read),
  1,
  'worker reads the pending enrichment job'
);

SELECT ok(
  (SELECT public.archive_ai_enrichment_job(msg_id) FROM p4_queue_read LIMIT 1),
  'worker archives the processed message'
);

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.q_ai_enrichment
   WHERE message->>'node_id' = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'),
  0,
  'archive removes the message from the active queue'
);

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.a_ai_enrichment
   WHERE message->>'node_id' = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'),
  1,
  'archived message is retained for audit'
);

SELECT * FROM finish();

ROLLBACK;

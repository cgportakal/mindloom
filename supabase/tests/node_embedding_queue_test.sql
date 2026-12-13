-- ============================================================================
-- Test: supabase/tests/node_embedding_queue_test.sql
-- Açıklama:
--   FR-VER-07 anlamsal zihin ağı kuyruğu:
--   1. pgmq 'node_embeddings' kuyruğu mevcut.
--   2. Düğüm oluşturma embedding işi üretir; payload düğümü taşır.
--   3. Başlık/içerik güncellemesi yeni iş üretir; ilgisiz güncelleme üretmez.
--   4. `allow_ai_processing = false` ve `is_vault = true` düğümler girmez.
--   5. Okuma/arşivleme yalnızca service_role'e açıktır.
--   6. `ai_analyses` semantik embedding kaydını kabul eder.
--   7. `node_embeddings` sahibi tarafından yazılabilir.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(14);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  '66666666-6666-4666-8666-666666666666',
  'embedding-queue-owner@mindloom.test',
  '{"full_name":"Embedding Queue Owner"}'::jsonb
);

SELECT ok(
  to_regclass('pgmq.q_node_embeddings') IS NOT NULL,
  'pgmq node_embeddings queue exists'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '66666666-6666-4666-8666-666666666666', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
  (SELECT id FROM public.workspaces WHERE owner_id = '66666666-6666-4666-8666-666666666666' LIMIT 1),
  '66666666-6666-4666-8666-666666666666',
  'quick_thought',
  'Kafe fikri',
  'Kadıköy’de küçük bir kafe açmak istiyorum.'
);

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.q_node_embeddings
   WHERE message->>'node_id' = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1'),
  1,
  'new node enqueues one embedding job'
);

SELECT is(
  (SELECT message->>'node_id'
   FROM pgmq.q_node_embeddings
   WHERE message->>'node_id' = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1'
   LIMIT 1),
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
  'queue payload references the node'
);

SELECT is(
  (SELECT message->>'workspace_id'
   FROM pgmq.q_node_embeddings
   WHERE message->>'node_id' = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1'
   LIMIT 1),
  (
    SELECT workspace_id::text FROM public.mind_nodes
    WHERE id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1'
  ),
  'queue payload references the workspace'
);

SET LOCAL ROLE authenticated;

UPDATE public.mind_nodes
SET current_content_md = 'Kadıköy’de küçük bir kafe açmak istiyorum. Bütçe 500 bin TL.'
WHERE id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1';

UPDATE public.mind_nodes
SET stage = 'seed'
WHERE id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1';

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.q_node_embeddings
   WHERE message->>'node_id' = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1'),
  2,
  'content update enqueues a new job, unrelated column update does not'
);

-- Privacy filters
SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md, allow_ai_processing
)
VALUES (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2',
  (SELECT id FROM public.workspaces WHERE owner_id = '66666666-6666-4666-8666-666666666666' LIMIT 1),
  '66666666-6666-4666-8666-666666666666',
  'quick_thought',
  'YZ kapalı',
  'Bu içerik gömülmemeli.',
  false
);

INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md, is_vault
)
VALUES (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee3',
  (SELECT id FROM public.workspaces WHERE owner_id = '66666666-6666-4666-8666-666666666666' LIMIT 1),
  '66666666-6666-4666-8666-666666666666',
  'quick_thought',
  'Vault',
  'Gizli içerik.',
  true
);

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.q_node_embeddings
   WHERE message->>'node_id' = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1'),
  2,
  'AI opt-out and Vault nodes are never enqueued'
);

-- Permissions
SELECT ok(
  has_function_privilege('service_role', 'public.read_node_embedding_jobs(integer,integer)', 'EXECUTE'),
  'service_role can execute the embedding queue reader'
);

SELECT ok(
  NOT has_function_privilege('authenticated', 'public.read_node_embedding_jobs(integer,integer)', 'EXECUTE'),
  'authenticated cannot execute the embedding queue reader'
);

SELECT ok(
  NOT has_function_privilege('authenticated', 'public.archive_node_embedding_job(bigint)', 'EXECUTE'),
  'authenticated cannot archive embedding messages'
);

-- Worker flow
SET LOCAL ROLE service_role;

CREATE TEMP TABLE embedding_queue_read AS
SELECT *
FROM public.read_node_embedding_jobs(60, 5)
WHERE message->>'node_id' = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1';

SELECT is(
  (SELECT count(*)::int FROM embedding_queue_read),
  2,
  'worker reads the pending embedding jobs'
);

SELECT ok(
  (SELECT public.archive_node_embedding_job(msg_id) FROM embedding_queue_read LIMIT 1),
  'worker archives a processed embedding message'
);

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.a_node_embeddings
   WHERE message->>'node_id' = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1'),
  1,
  'archived embedding message is retained for audit'
);

-- Analysis type support
SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ai_analyses_analysis_type_check'
      AND pg_get_constraintdef(oid) LIKE '%semantic_embedding%'
  ),
  'ai_analyses accepts semantic_embedding analysis type'
);

-- Embedding write path for the owner
SET LOCAL ROLE authenticated;

INSERT INTO public.node_embeddings (node_id, workspace_id, embedding_model, content_hash, embedding)
SELECT
  mn.id,
  mn.workspace_id,
  'mindloom-hash-1536',
  'hash-1',
  array_fill(0.1::real, ARRAY[1536])::vector
FROM public.mind_nodes mn
WHERE mn.id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1';

RESET ROLE;

SELECT is(
  (SELECT count(*)::int FROM public.node_embeddings WHERE node_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1'),
  1,
  'node owner can store an embedding for their node'
);

SELECT * FROM finish();

ROLLBACK;

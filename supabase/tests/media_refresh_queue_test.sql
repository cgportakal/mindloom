-- ============================================================================
-- Test: supabase/tests/media_refresh_queue_test.sql
-- Açıklama:
--   STT/OCR sonrası düğüm işlerinin yeniden kuyruğa alınması:
--   1. Fonksiyon yalnızca service_role'e açıktır.
--   2. Uygun düğüm için hem YZ hem embedding kuyruğuna birer iş eklenir.
--   3. Gizli Kasa düğümü için iş üretilmez.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(4);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  '33333333-3333-4333-8333-333333333333',
  'media-refresh@mindloom.test',
  '{"full_name":"Media Refresh"}'::jsonb
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '33333333-3333-4333-8333-333333333333', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'abababab-abab-4bab-8bab-abababababa1',
  (SELECT id FROM public.workspaces WHERE owner_id = '33333333-3333-4333-8333-333333333333' LIMIT 1),
  '33333333-3333-4333-8333-333333333333',
  'quick_thought',
  '',
  ''
);

INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md, is_vault
)
VALUES (
  'abababab-abab-4bab-8bab-abababababa2',
  (SELECT id FROM public.workspaces WHERE owner_id = '33333333-3333-4333-8333-333333333333' LIMIT 1),
  '33333333-3333-4333-8333-333333333333',
  'quick_thought',
  'Vault',
  '',
  true
);

RESET ROLE;

CREATE TEMP TABLE queue_baseline AS
SELECT
  (SELECT count(*)::int FROM pgmq.q_ai_enrichment) AS ai_count,
  (SELECT count(*)::int FROM pgmq.q_node_embeddings) AS embed_count;

SELECT ok(
  has_function_privilege('service_role', 'public.enqueue_node_processing(uuid)', 'EXECUTE'),
  'service_role can enqueue node processing'
);

SELECT ok(
  NOT has_function_privilege('authenticated', 'public.enqueue_node_processing(uuid)', 'EXECUTE'),
  'authenticated cannot enqueue node processing'
);

SET LOCAL ROLE service_role;

SELECT public.enqueue_node_processing('abababab-abab-4bab-8bab-abababababa1');

RESET ROLE;

SELECT is(
  (
    (SELECT count(*)::int FROM pgmq.q_ai_enrichment) - (SELECT ai_count FROM queue_baseline)
  )
  + (
    (SELECT count(*)::int FROM pgmq.q_node_embeddings) - (SELECT embed_count FROM queue_baseline)
  ),
  2,
  'eligible node enqueues one enrichment and one embedding job'
);

SET LOCAL ROLE service_role;

SELECT public.enqueue_node_processing('abababab-abab-4bab-8bab-abababababa2');

RESET ROLE;

SELECT is(
  (
    (SELECT count(*)::int FROM pgmq.q_ai_enrichment) - (SELECT ai_count FROM queue_baseline)
  )
  + (
    (SELECT count(*)::int FROM pgmq.q_node_embeddings) - (SELECT embed_count FROM queue_baseline)
  ),
  2,
  'vault node does not enqueue any job'
);

SELECT * FROM finish();

ROLLBACK;

-- ============================================================================
-- Test: supabase/tests/free_time_view_test.sql
-- Açıklama: FR-REM-03 Boş zaman & mod asistanı görünümü — security_invoker,
--           tamamlanmış/arşiv/Vault filtreleri ve RLS izolasyonu.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(5);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'v_free_time_candidates'
      AND c.relkind = 'v'
      AND coalesce('security_invoker=true' = any(c.reloptions), false)
  ),
  'v_free_time_candidates exists with security_invoker'
);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1',
    'free-time-owner@mindloom.test',
    '{"full_name":"Free Time Owner"}'::jsonb
  ),
  (
    'f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2',
    'free-time-other@mindloom.test',
    '{"full_name":"Free Time Other"}'::jsonb
  );

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md, stage, is_vault, allow_ai_processing
)
SELECT
  v.id::uuid,
  (SELECT id FROM public.workspaces WHERE owner_id = 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1' LIMIT 1),
  'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1',
  'media_item',
  v.title,
  v.content,
  v.stage,
  v.is_vault,
  v.allow_ai
FROM (VALUES
  ('c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1', 'Kısa makale', 'İçerik', 'seed', false, true),
  ('c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2', 'Yarım makale', 'İçerik', 'seed', false, true),
  ('c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3', 'Bitmiş makale', 'İçerik', 'seed', false, true),
  ('c4c4c4c4-c4c4-4c4c-8c4c-c4c4c4c4c4c4', 'Arşiv makale', 'İçerik', 'archived', false, true),
  ('c5c5c5c5-c5c5-4c5c-8c5c-c5c5c5c5c5c5', 'Kasa makale', 'İçerik', 'seed', true, false)
) AS v(id, title, content, stage, is_vault, allow_ai)
WHERE v.id::text IS NOT NULL;

INSERT INTO public.media_items (
  node_id, workspace_id, media_subtype, consumption_status,
  estimated_duration_minutes, progress_percent
)
SELECT
  v.id,
  (SELECT id FROM public.workspaces WHERE owner_id = 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1' LIMIT 1),
  'article',
  v.status,
  v.duration,
  v.progress
FROM (VALUES
  ('c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1'::uuid, 'queued', 12, 0),
  ('c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2'::uuid, 'in_progress', 20, 35),
  ('c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'::uuid, 'completed', 10, 100),
  ('c4c4c4c4-c4c4-4c4c-8c4c-c4c4c4c4c4c4'::uuid, 'queued', 10, 0),
  ('c5c5c5c5-c5c5-4c5c-8c5c-c5c5c5c5c5c5'::uuid, 'queued', 10, 0)
) AS v(id, status, duration, progress);

SELECT is(
  (
    SELECT count(*)::int
    FROM public.v_free_time_candidates
    WHERE node_id IN (
      'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1',
      'c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2',
      'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3',
      'c4c4c4c4-c4c4-4c4c-8c4c-c4c4c4c4c4c4',
      'c5c5c5c5-c5c5-4c5c-8c5c-c5c5c5c5c5c5'
    )
  ),
  2,
  'owner sees queued and in-progress candidates only'
);

SELECT is(
  (
    SELECT estimated_duration_minutes
    FROM public.v_free_time_candidates
    WHERE node_id = 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1'
  ),
  12,
  'view exposes estimated duration'
);

SELECT ok(
  (
    SELECT count(*)::int
    FROM public.v_free_time_candidates
    WHERE node_id IN (
      'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3',
      'c4c4c4c4-c4c4-4c4c-8c4c-c4c4c4c4c4c4',
      'c5c5c5c5-c5c5-4c5c-8c5c-c5c5c5c5c5c5'
    )
  ) = 0,
  'completed, archived and vault items are excluded'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.v_free_time_candidates
    WHERE node_id = 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1'
  ),
  0,
  'other users cannot see another workspace candidates'
);

SELECT * FROM finish();

ROLLBACK;

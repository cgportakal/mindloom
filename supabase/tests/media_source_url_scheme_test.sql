-- ============================================================================
-- Test: supabase/tests/media_source_url_scheme_test.sql
-- Açıklama: media_items.source_url için http(s) şema constraint'i.
-- ============================================================================

BEGIN;

SELECT plan(3);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'media_items_source_url_scheme'
      AND conrelid = 'public.media_items'::regclass
  ),
  'media_items has the source_url scheme constraint'
);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1',
  'media-scheme@mindloom.test',
  '{"full_name":"Media Scheme"}'::jsonb
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1',
  (SELECT id FROM public.workspaces WHERE owner_id = 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1' LIMIT 1),
  'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1',
  'business_idea',
  'Media source scheme test',
  'Test content'
);

SELECT throws_ok(
  $$
  INSERT INTO public.media_items (node_id, workspace_id, media_subtype, source_url)
  VALUES (
    'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1',
    (SELECT id FROM public.workspaces WHERE owner_id = 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1' LIMIT 1),
    'video',
    'javascript:alert(1)'
  )
  $$,
  '23514',
  NULL,
  'rejects non-http source_url'
);

SELECT lives_ok(
  $$
  INSERT INTO public.media_items (node_id, workspace_id, media_subtype, source_url)
  VALUES (
    'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1',
    (SELECT id FROM public.workspaces WHERE owner_id = 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1' LIMIT 1),
    'video',
    'https://example.com/video'
  )
  $$,
  'accepts https source_url'
);

RESET ROLE;
SELECT * FROM finish();
ROLLBACK;

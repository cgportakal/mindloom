-- ============================================================================
-- Test: supabase/tests/media_cover_image_url_scheme_test.sql
-- Açıklama: media_items.cover_image_url için http(s) şema constraint'i.
-- ============================================================================

BEGIN;

SELECT plan(3);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'media_items_cover_image_url_scheme'
      AND conrelid = 'public.media_items'::regclass
  ),
  'media_items has the cover_image_url scheme constraint'
);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  'c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2',
  'media-cover-scheme@mindloom.test',
  '{"full_name":"Media Cover Scheme"}'::jsonb
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'd2d2d2d2-d2d2-4d2d-8d2d-d2d2d2d2d2d2',
  (SELECT id FROM public.workspaces WHERE owner_id = 'c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2' LIMIT 1),
  'c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2',
  'business_idea',
  'Media cover scheme test',
  'Test content'
);

SELECT throws_ok(
  $$
  INSERT INTO public.media_items (node_id, workspace_id, media_subtype, cover_image_url)
  VALUES (
    'd2d2d2d2-d2d2-4d2d-8d2d-d2d2d2d2d2d2',
    (SELECT id FROM public.workspaces WHERE owner_id = 'c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2' LIMIT 1),
    'video',
    'javascript:alert(1)'
  )
  $$,
  '23514',
  NULL,
  'rejects non-http cover_image_url'
);

SELECT lives_ok(
  $$
  INSERT INTO public.media_items (node_id, workspace_id, media_subtype, cover_image_url)
  VALUES (
    'd2d2d2d2-d2d2-4d2d-8d2d-d2d2d2d2d2d2',
    (SELECT id FROM public.workspaces WHERE owner_id = 'c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2' LIMIT 1),
    'video',
    'https://example.com/cover.jpg'
  )
  $$,
  'accepts https cover_image_url'
);

RESET ROLE;
SELECT * FROM finish();
ROLLBACK;

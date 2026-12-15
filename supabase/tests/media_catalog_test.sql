-- ============================================================================
-- Test: supabase/tests/media_catalog_test.sql
-- Açıklama: FR-MED-06 Film/dizi/kitap katalog kartı — özet kolonu, katalog
--           meta verisiyle insert ve çok kiracılı RLS izolasyonu.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(5);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'media_items'
      AND column_name = 'summary'
  ),
  'media_items has the summary column'
);

SELECT ok(
  to_regclass('public.media_items_catalog_lookup_idx') IS NOT NULL,
  'media_items has the external catalog lookup index'
);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1',
    'catalog-owner@mindloom.test',
    '{"full_name":"Catalog Owner"}'::jsonb
  ),
  (
    'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2',
    'catalog-other@mindloom.test',
    '{"full_name":"Catalog Other"}'::jsonb
  );

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md
)
VALUES (
  'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1',
  (SELECT id FROM public.workspaces WHERE owner_id = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1' LIMIT 1),
  'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1',
  'media_item',
  'Inception',
  'Rüyalara giren hırsız.'
);

SELECT lives_ok(
  $$
  INSERT INTO public.media_items (
    node_id, workspace_id, media_subtype, source_url, external_catalog_source,
    external_catalog_id, creator_or_author, release_year, cover_image_url,
    external_rating, summary, watch_or_listen_providers
  )
  SELECT
    id, workspace_id, 'movie', 'https://www.themoviedb.org/movie/27205',
    'tmdb', '27205', 'Christopher Nolan', 2010,
    'https://image.tmdb.org/t/p/w500/poster.jpg', 8.36,
    'Rüyalara giren bir hırsızın son görevi.', '[{"provider":"Netflix"}]'::jsonb
  FROM public.mind_nodes
  WHERE id = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'
  $$,
  'owner can insert a media catalog card with summary'
);

SELECT is(
  (
    SELECT summary
    FROM public.media_items
    WHERE node_id = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'
  ),
  'Rüyalara giren bir hırsızın son görevi.',
  'owner can read the stored catalog summary'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.media_items
    WHERE node_id = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'
  ),
  0,
  'other users cannot read another workspace catalog card'
);

SELECT * FROM finish();

ROLLBACK;

-- ============================================================================
-- Test: supabase/tests/hybrid_search_nodes_test.sql
-- Açıklama: hybrid_search_nodes RPC'si metin + vektör birleşik arama yapar;
--           vault ve allow_ai_processing=false düğümleri vektör aramasından
--           dışlar; SECURITY INVOKER olarak RLS'ye tabidir.
-- ============================================================================

BEGIN;

SELECT plan(6);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'hybrid_search_nodes'
      AND p.prosecdef = false
  ),
  'hybrid_search_nodes exists as security invoker'
);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3',
  'hybrid-search@mindloom.test',
  '{"full_name":"Hybrid Search"}'::jsonb
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes
  (id, workspace_id, created_by, node_type, title, current_content_md, is_vault, allow_ai_processing)
VALUES
  ('e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e1',
   (SELECT id FROM public.workspaces WHERE owner_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3' LIMIT 1),
   'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3', 'business_idea', 'Kahve dükkanı', 'kahve dükkanı açma fikri', false, true),
  ('e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e2',
   (SELECT id FROM public.workspaces WHERE owner_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3' LIMIT 1),
   'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3', 'business_idea', 'Vektör benzeri', 'anlamsal komşu not', false, true),
  ('e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e3',
   (SELECT id FROM public.workspaces WHERE owner_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3' LIMIT 1),
   'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3', 'business_idea', 'Kahve kasa', 'kahve gizli kasa', true, true),
  ('e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e4',
   (SELECT id FROM public.workspaces WHERE owner_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3' LIMIT 1),
   'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3', 'business_idea', 'YZ opt-out', 'anlamsal ama YZ kapalı', false, false);

INSERT INTO public.node_embeddings (node_id, workspace_id, embedding_model, content_hash, embedding)
SELECT
  mn.id,
  mn.workspace_id,
  'mindloom-hash-1536',
  'hybrid-hash-' || right(mn.id::text, 1),
  array_fill(1.0::real, ARRAY[1536])::vector(1536)
FROM public.mind_nodes mn
WHERE mn.id IN (
  'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e1',
  'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e2',
  'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e3',
  'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e4'
);

SELECT is(
  (SELECT count(*)::int
   FROM public.hybrid_search_nodes(
     'kahve'::text,
     array_fill(1.0::real, ARRAY[1536])::vector(1536),
     (SELECT id FROM public.workspaces WHERE owner_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3' LIMIT 1)
   )
   WHERE id IN (
     'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e1',
     'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e2'
   )),
  2,
  'hybrid returns both text and vector matches'
);

SELECT is(
  (SELECT count(*)::int
   FROM public.hybrid_search_nodes(
     'kahve'::text,
     array_fill(1.0::real, ARRAY[1536])::vector(1536),
     (SELECT id FROM public.workspaces WHERE owner_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3' LIMIT 1)
   )
   WHERE id = 'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e3'),
  0,
  'hybrid excludes vault nodes by default'
);

SELECT is(
  (SELECT count(*)::int
   FROM public.hybrid_search_nodes(
     'kahve'::text,
     array_fill(1.0::real, ARRAY[1536])::vector(1536),
     (SELECT id FROM public.workspaces WHERE owner_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3' LIMIT 1)
   )
   WHERE id = 'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e4'),
  0,
  'hybrid excludes allow_ai_processing=false nodes from vector search'
);

SELECT ok(
  (SELECT text_score IS NOT NULL
   FROM public.hybrid_search_nodes(
     'kahve'::text,
     array_fill(1.0::real, ARRAY[1536])::vector(1536),
     (SELECT id FROM public.workspaces WHERE owner_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3' LIMIT 1)
   )
   WHERE id = 'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e1'),
  'text match exposes a text score'
);

SELECT ok(
  (SELECT vector_score >= 0.99
   FROM public.hybrid_search_nodes(
     'kahve'::text,
     array_fill(1.0::real, ARRAY[1536])::vector(1536),
     (SELECT id FROM public.workspaces WHERE owner_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3' LIMIT 1)
   )
   WHERE id = 'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e2'),
  'vector match exposes a cosine similarity score'
);

RESET ROLE;
SELECT * FROM finish();
ROLLBACK;

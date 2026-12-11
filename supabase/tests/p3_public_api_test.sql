-- ============================================================================
-- Test: supabase/tests/p3_public_api_test.sql
-- Açıklama:
--   P3 public RPC sarmalayıcıları: authenticated erişim, anon reddi,
--   başka kullanıcı izolasyonu ve rollback davranışı.
-- ============================================================================

BEGIN;

SELECT plan(7);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  ('66666666-6666-4666-8666-666666666666', 'p3-api-owner@mindloom.test', '{"full_name":"P3 API Owner"}'::jsonb),
  ('77777777-7777-4777-8777-777777777777', 'p3-api-other@mindloom.test', '{"full_name":"P3 API Other"}'::jsonb);

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  (SELECT id FROM public.workspaces WHERE owner_id = '66666666-6666-4666-8666-666666666666' LIMIT 1),
  '66666666-6666-4666-8666-666666666666',
  'quick_thought',
  'API v1',
  'API içerik v1'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '66666666-6666-4666-8666-666666666666', 'role', 'authenticated')::text,
  true
);
SET LOCAL ROLE authenticated;

SELECT lives_ok(
  $$SELECT public.commit_node_version(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      'API v2',
      'API içerik v2'
    )$$,
  'authenticated owner can call the public commit wrapper'
);

SELECT is(
  (
    SELECT v.version_number FROM public.node_versions v
    JOIN public.node_branches b ON b.head_version_id = v.id
    WHERE b.node_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee' AND b.is_default
  ),
  2,
  'public wrapper creates the next version'
);

SELECT lives_ok(
  $$SELECT public.rollback_node_version((
      SELECT v.id FROM public.node_versions v
      JOIN public.node_branches b ON b.id = v.branch_id
      WHERE b.node_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
        AND b.is_default
        AND v.version_number = 1
    ))$$,
  'public wrapper can roll back to an older version'
);

SELECT lives_ok(
  $$SELECT public.commit_node_version(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      'API v4',
      'API içerik v4',
      'YZ sentezi uygulandı',
      'ai_synthesis'
    )$$,
  'public wrapper can commit an AI synthesis version'
);

SELECT is(
  (
    SELECT v.author_kind FROM public.node_versions v
    JOIN public.node_branches b ON b.head_version_id = v.id
    WHERE b.node_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee' AND b.is_default
  ),
  'ai_synthesis',
  'AI synthesis versions record author_kind'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '77777777-7777-4777-8777-777777777777', 'role', 'authenticated')::text,
  true
);

SELECT throws_ok(
  $$SELECT public.commit_node_version(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      'Saldırı',
      'Saldırı'
    )$$,
  'P0001',
  'NODE_NOT_FOUND',
  'another user is rejected by the public wrapper'
);

RESET ROLE;
SELECT set_config('request.jwt.claims', '', true);

SELECT throws_ok(
  $$SELECT public.commit_node_version(
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      'Anonim',
      'Anonim'
    )$$,
  'P0001',
  'UNAUTHENTICATED',
  'anonymous callers are rejected'
);

SELECT * FROM finish();

ROLLBACK;

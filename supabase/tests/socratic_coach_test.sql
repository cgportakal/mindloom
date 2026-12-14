-- ============================================================================
-- Test: supabase/tests/socratic_coach_test.sql
-- Açıklama: FR-AI-02 Sokratik 5N1K koçu — ai_sessions oturumu, socratic_qa
--           timeline kaydı, analiz türü ve çok kiracılı RLS izolasyonu.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(9);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    '77777777-7777-4777-8777-777777777777',
    'socratic-owner@mindloom.test',
    '{"full_name":"Socratic Owner"}'::jsonb
  ),
  (
    '66666666-6666-4666-8666-666666666661',
    'socratic-other@mindloom.test',
    '{"full_name":"Socratic Other"}'::jsonb
  );

SELECT ok(
  (
    SELECT pg_get_constraintdef(oid) LIKE '%socratic_coach%'
    FROM pg_constraint
    WHERE conname = 'ai_analyses_analysis_type_check'
  ),
  'ai_analyses accepts socratic_coach analysis type'
);

SELECT ok(
  to_regclass('public.ai_sessions_node_mode_created_idx') IS NOT NULL,
  'ai_sessions has node/mode/created lookup index'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '77777777-7777-4777-8777-777777777777', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
  (SELECT id FROM public.workspaces WHERE owner_id = '77777777-7777-4777-8777-777777777777' LIMIT 1),
  '77777777-7777-4777-8777-777777777777',
  'business_idea',
  'Sokratik kafe fikri',
  'Kadıköyde küçük bir kafe açmak istiyorum.'
);

INSERT INTO public.ai_sessions (
  id, workspace_id, node_id, branch_id, created_by, session_mode,
  messages, unanswered_questions, completeness_score
)
SELECT
  'ffffffff-ffff-4fff-8fff-fffffffffff1',
  mn.workspace_id,
  mn.id,
  mn.active_branch_id,
  mn.created_by,
  'socratic_5w1h',
  jsonb_build_array(
    jsonb_build_object('role', 'assistant', 'content', 'Hedef müşterin kim?')
  ),
  jsonb_build_array(
    jsonb_build_object(
      'question', 'Hedef müşterin kim?',
      'dimension', 'audience',
      'suggestions', jsonb_build_array('Genç profesyoneller', 'Yerel sakinler', 'Küçük işletmeler')
    )
  ),
  25
FROM public.mind_nodes mn
WHERE mn.id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1';

UPDATE public.ai_sessions
SET
  completeness_score = 40,
  messages = messages || jsonb_build_array(
    jsonb_build_object('role', 'user', 'content', 'Genç profesyoneller')
  )
WHERE id = 'ffffffff-ffff-4fff-8fff-fffffffffff1';

INSERT INTO public.timeline_entries (
  id, workspace_id, node_id, branch_id, created_by, entry_type, body_md,
  structured_payload, client_mutation_id
)
SELECT
  'dddddddd-dddd-4ddd-8ddd-ddddddddddd1',
  mn.workspace_id,
  mn.id,
  mn.active_branch_id,
  mn.created_by,
  'socratic_qa',
  'Genç profesyoneller',
  jsonb_build_object(
    'session_id', 'ffffffff-ffff-4fff-8fff-fffffffffff1',
    'question', 'Hedef müşterin kim?',
    'dimension', 'audience'
  ),
  'socratic-test-entry-1'
FROM public.mind_nodes mn
WHERE mn.id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1';

RESET ROLE;

SELECT is(
  (SELECT completeness_score::int FROM public.ai_sessions
    WHERE id = 'ffffffff-ffff-4fff-8fff-fffffffffff1'),
  40,
  'owner can create and update a socratic session'
);

SELECT is(
  (SELECT count(*)::int FROM public.timeline_entries
    WHERE id = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'
      AND entry_type = 'socratic_qa'),
  1,
  'owner can record socratic answers in the timeline'
);

SELECT is(
  (SELECT (structured_payload->>'question') FROM public.timeline_entries
    WHERE id = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'),
  'Hedef müşterin kim?',
  'socratic timeline entry stores the asked question'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '66666666-6666-4666-8666-666666666661', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  (SELECT count(*)::int FROM public.ai_sessions
    WHERE id = 'ffffffff-ffff-4fff-8fff-fffffffffff1'),
  0,
  'other users cannot read sessions from another workspace'
);

WITH updated AS (
  UPDATE public.ai_sessions
  SET completeness_score = 99
  WHERE id = 'ffffffff-ffff-4fff-8fff-fffffffffff1'
  RETURNING 1
)
SELECT is(
  (SELECT count(*)::int FROM updated),
  0,
  'other users cannot update sessions from another workspace'
);

RESET ROLE;

SELECT is(
  (SELECT completeness_score::int FROM public.ai_sessions
    WHERE id = 'ffffffff-ffff-4fff-8fff-fffffffffff1'),
  40,
  'other users cannot change the owner session score'
);

SELECT ok(
  (SELECT updated_at IS NOT NULL FROM public.ai_sessions
    WHERE id = 'ffffffff-ffff-4fff-8fff-fffffffffff1'),
  'socratic session keeps its audit timestamp'
);

SELECT * FROM finish();

ROLLBACK;

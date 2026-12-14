-- ============================================================================
-- Test: supabase/tests/timeline_entry_revisions_test.sql
-- Açıklama: FAZ 2 timeline revizyonları — append-only düzeltme, RLS ve
--           AI/embedding yeniden kuyruğa alma.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(9);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    '99999999-9999-4999-8999-999999999999',
    'revision-owner@mindloom.test',
    '{"full_name":"Revision Owner"}'::jsonb
  ),
  (
    '88888888-8888-4888-8888-888888888881',
    'revision-other@mindloom.test',
    '{"full_name":"Revision Other"}'::jsonb
  );

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '99999999-9999-4999-8999-999999999999', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4',
  (SELECT id FROM public.workspaces WHERE owner_id = '99999999-9999-4999-8999-999999999999' LIMIT 1),
  '99999999-9999-4999-8999-999999999999',
  'quick_thought',
  'Transkript fikri',
  'Sesli not.'
);

INSERT INTO public.timeline_entries (
  id, workspace_id, node_id, created_by, entry_type, body_md, transcript_text, client_mutation_id
)
SELECT
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc4',
  mn.workspace_id,
  mn.id,
  mn.created_by,
  'voice_memo',
  '',
  'Orijinal transkript',
  'revision-test-entry'
FROM public.mind_nodes mn
WHERE mn.id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4';

INSERT INTO public.timeline_entry_revisions (
  workspace_id, node_id, timeline_entry_id, created_by, corrected_text
)
SELECT
  mn.workspace_id,
  mn.id,
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc4',
  (select auth.uid()),
  'Düzeltilmiş transkript'
FROM public.mind_nodes mn
WHERE mn.id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4';

RESET ROLE;

SELECT is(
  (SELECT count(*)::int FROM public.timeline_entry_revisions
    WHERE node_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4'),
  1,
  'owner can append a timeline revision'
);

SELECT is(
  (SELECT corrected_text FROM public.timeline_entry_revisions
    WHERE timeline_entry_id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc4'
    LIMIT 1),
  'Düzeltilmiş transkript',
  'revision stores corrected text'
);

SELECT is(
  (SELECT transcript_text FROM public.timeline_entries
    WHERE id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc4'),
  'Orijinal transkript',
  'original timeline entry remains unchanged'
);

SELECT is(
  (SELECT count(*)::int FROM pgmq.q_ai_enrichment
    WHERE message->>'node_id' = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4'),
  2,
  'revision enqueues ai enrichment'
);

SELECT is(
  (SELECT count(*)::int FROM pgmq.q_node_embeddings
    WHERE message->>'node_id' = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4'),
  2,
  'revision enqueues embedding'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.timeline_entry_revisions', 'UPDATE'),
  'authenticated cannot update timeline revisions'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.timeline_entry_revisions', 'DELETE'),
  'authenticated cannot delete timeline revisions'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '88888888-8888-4888-8888-888888888881', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  (SELECT count(*)::int FROM public.timeline_entry_revisions
    WHERE node_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4'),
  0,
  'other users cannot read revisions from another workspace'
);

SELECT throws_ok(
  $$
  INSERT INTO public.timeline_entry_revisions (
    workspace_id, node_id, timeline_entry_id, created_by, corrected_text
  )
  VALUES (
    (SELECT id FROM public.workspaces WHERE owner_id = '99999999-9999-4999-8999-999999999999' LIMIT 1),
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4',
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc4',
    (select auth.uid()),
    'Yetkisiz düzeltme'
  )
  $$,
  '42501',
  NULL,
  'other users cannot insert revisions into another workspace'
);

SELECT * FROM finish();

ROLLBACK;

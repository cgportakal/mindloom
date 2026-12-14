-- ============================================================================
-- Test: supabase/tests/document_synthesis_test.sql
-- Açıklama: FR-VER-04 canlı ana doküman sentezi — ai_synthesis versiyonu,
--           change_summary, version_snapshot timeline kaydı ve maliyet defteri.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(8);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  '55555555-5555-4555-8555-555555555551',
  'synthesis-owner@mindloom.test',
  '{"full_name":"Synthesis Owner"}'::jsonb
);

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f1',
  (SELECT id FROM public.workspaces WHERE owner_id = '55555555-5555-4555-8555-555555555551' LIMIT 1),
  '55555555-5555-4555-8555-555555555551',
  'business_idea',
  'Sentez fikri',
  'v1 içerik'
);

SELECT ok(
  (
    SELECT pg_get_constraintdef(oid) LIKE '%document_synthesis%'
    FROM pg_constraint
    WHERE conname = 'ai_analyses_analysis_type_check'
  ),
  'ai_analyses accepts document_synthesis analysis type'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '55555555-5555-4555-8555-555555555551', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT lives_ok(
  $$
  SELECT public.commit_node_version(
    'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f1',
    'Sentez fikri',
    'v1 içerik' || chr(10) || chr(10) || '## Yeni Eklemeler' || chr(10) || 'Saha gözlemi notu',
    'Saha gözlemi ve yeni not ana dokümana işlendi',
    'ai_synthesis'
  )
  $$,
  'owner can commit an ai_synthesis version'
);

RESET ROLE;

SELECT is(
  (
    SELECT v.version_number
    FROM public.node_versions v
    JOIN public.node_branches b ON b.head_version_id = v.id
    WHERE b.node_id = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f1'
      AND b.is_default
  ),
  2,
  'synthesis commit creates v2 as the new head'
);

SELECT is(
  (
    SELECT v.author_kind
    FROM public.node_versions v
    JOIN public.node_branches b ON b.head_version_id = v.id
    WHERE b.node_id = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f1'
      AND b.is_default
  ),
  'ai_synthesis',
  'synthesis version records author_kind=ai_synthesis'
);

SELECT is(
  (
    SELECT v.change_summary
    FROM public.node_versions v
    JOIN public.node_branches b ON b.head_version_id = v.id
    WHERE b.node_id = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f1'
      AND b.is_default
  ),
  'Saha gözlemi ve yeni not ana dokümana işlendi',
  'synthesis version stores the change summary'
);

SELECT ok(
  (
    SELECT current_content_md LIKE '%Saha gözlemi notu%'
    FROM public.mind_nodes
    WHERE id = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f1'
  ),
  'synthesis mirrors the new content onto the live document'
);

SELECT is(
  (
    SELECT structured_payload->>'change_summary'
    FROM public.timeline_entries
    WHERE node_id = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f1'
      AND entry_type = 'version_snapshot'
    ORDER BY created_at DESC
    LIMIT 1
  ),
  'Saha gözlemi ve yeni not ana dokümana işlendi',
  'synthesis writes a version_snapshot timeline entry with the summary'
);

SET LOCAL ROLE service_role;

SELECT lives_ok(
  $$
  INSERT INTO public.ai_analyses (
    workspace_id,
    node_id,
    branch_id,
    requested_by,
    analysis_type,
    status,
    provider_model,
    result_markdown,
    result_structured,
    completed_at
  )
  SELECT
    mn.workspace_id,
    mn.id,
    mn.active_branch_id,
    mn.created_by,
    'document_synthesis',
    'completed',
    'stub-deterministic',
    'Saha gözlemi ve yeni not ana dokümana işlendi',
    jsonb_build_object(
      'changeSummary', 'Saha gözlemi ve yeni not ana dokümana işlendi',
      'synthesizedContent', mn.current_content_md
    ),
    now()
  FROM public.mind_nodes mn
  WHERE mn.id = 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f1'
  $$,
  'service_role can record a document_synthesis ledger row'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;

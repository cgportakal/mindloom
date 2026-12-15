-- ============================================================================
-- Test: supabase/tests/advisory_board_test.sql
-- Açıklama: FR-AI-04 Sanal Danışma Kurulu / SWOT + Lean Canvas —
--           advisory_board_swot ve lean_canvas analiz türleri, defter kaydı,
--           result_structured personel sayısı ve RLS izolasyonu.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(6);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    'c6c6c6c6-c6c6-4c6c-8c6c-c6c6c6c6c6c1',
    'board-owner@mindloom.test',
    '{"full_name":"Board Owner"}'::jsonb
  ),
  (
    'c6c6c6c6-c6c6-4c6c-8c6c-c6c6c6c6c6c2',
    'board-other@mindloom.test',
    '{"full_name":"Board Other"}'::jsonb
  );

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'd6d6d6d6-d6d6-4d6d-8d6d-d6d6d6d6d6d1',
  (SELECT id FROM public.workspaces WHERE owner_id = 'c6c6c6c6-c6c6-4c6c-8c6c-c6c6c6c6c6c1' LIMIT 1),
  'c6c6c6c6-c6c6-4c6c-8c6c-c6c6c6c6c6c1',
  'business_idea',
  'Danışma kurulu test fikri',
  'Kadıköyde küçük bir kafe açmak istiyorum.'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ai_analyses_analysis_type_check'
      AND pg_get_constraintdef(oid) LIKE '%advisory_board_swot%'
  ),
  'ai_analyses accepts advisory_board_swot analysis type'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ai_analyses_analysis_type_check'
      AND pg_get_constraintdef(oid) LIKE '%lean_canvas%'
  ),
  'ai_analyses accepts lean_canvas analysis type'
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
    billing_source,
    prompt_tokens,
    completion_tokens,
    estimated_cost_usd,
    result_markdown,
    result_structured,
    completed_at
  )
  SELECT
    mn.workspace_id,
    mn.id,
    mn.active_branch_id,
    mn.created_by,
    'advisory_board_swot',
    'completed',
    'stub-deterministic',
    'platform_credit',
    800,
    600,
    0,
    'Danışma kurulu özeti',
    jsonb_build_object(
      'executiveSummary', 'Kurul özeti',
      'personaReviews', jsonb_build_array(
        jsonb_build_object('persona', 'finance'),
        jsonb_build_object('persona', 'marketing'),
        jsonb_build_object('persona', 'devil_advocate'),
        jsonb_build_object('persona', 'customer')
      ),
      'research_analysis_id', NULL,
      'currency_code', 'TRY'
    ),
    now()
  FROM public.mind_nodes mn
  WHERE mn.id = 'd6d6d6d6-d6d6-4d6d-8d6d-d6d6d6d6d6d1'
  $$,
  'service_role can record an advisory board ledger row'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'c6c6c6c6-c6c6-4c6c-8c6c-c6c6c6c6c6c1', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.ai_analyses
    WHERE node_id = 'd6d6d6d6-d6d6-4d6d-8d6d-d6d6d6d6d6d1'
      AND analysis_type = 'advisory_board_swot'
  ),
  1,
  'owner can read their advisory board ledger row'
);

SELECT is(
  (
    SELECT jsonb_array_length(result_structured->'personaReviews')
    FROM public.ai_analyses
    WHERE node_id = 'd6d6d6d6-d6d6-4d6d-8d6d-d6d6d6d6d6d1'
      AND analysis_type = 'advisory_board_swot'
    LIMIT 1
  ),
  4,
  'advisory board ledger stores four persona reviews'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'c6c6c6c6-c6c6-4c6c-8c6c-c6c6c6c6c6c2', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.ai_analyses
    WHERE node_id = 'd6d6d6d6-d6d6-4d6d-8d6d-d6d6d6d6d6d1'
      AND analysis_type = 'advisory_board_swot'
  ),
  0,
  'other users cannot read another workspace advisory board row'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;

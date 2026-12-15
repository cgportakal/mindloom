-- ============================================================================
-- Test: supabase/tests/market_research_test.sql
-- Açıklama: FR-AI-03 Bölge & Pazar Araştırması — location_market_research
--           maliyet defteri kaydı, kaynak (citations) alanı ve RLS izolasyonu.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(5);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    'a5a5a5a5-a5a5-4a5a-8a5a-a5a5a5a5a5a1',
    'research-owner@mindloom.test',
    '{"full_name":"Research Owner"}'::jsonb
  ),
  (
    'a5a5a5a5-a5a5-4a5a-8a5a-a5a5a5a5a5a2',
    'research-other@mindloom.test',
    '{"full_name":"Research Other"}'::jsonb
  );

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'b5b5b5b5-b5b5-4b5b-8b5b-b5b5b5b5b5b1',
  (SELECT id FROM public.workspaces WHERE owner_id = 'a5a5a5a5-a5a5-4a5a-8a5a-a5a5a5a5a5a1' LIMIT 1),
  'a5a5a5a5-a5a5-4a5a-8a5a-a5a5a5a5a5a1',
  'business_idea',
  'Kadıköy kafe fikri',
  'Kadıköyde küçük bir kafe açmak istiyorum.'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ai_analyses_analysis_type_check'
      AND pg_get_constraintdef(oid) LIKE '%location_market_research%'
  ),
  'ai_analyses accepts location_market_research analysis type'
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
    citations,
    completed_at
  )
  SELECT
    mn.workspace_id,
    mn.id,
    mn.active_branch_id,
    mn.created_by,
    'location_market_research',
    'completed',
    'stub-deterministic',
    'platform_credit',
    400,
    200,
    0,
    'Pazar araştırması özeti',
    jsonb_build_object(
      'executiveVerdict', jsonb_build_object('summary', 'Orta yoğunluk', 'competitionScore', 6),
      'query', jsonb_build_object('location', 'Kadıköy', 'category', 'kafe', 'radiusMeters', 1500, 'currencyCode', 'TRY'),
      'tool_provider', jsonb_build_object('web', 'stub', 'places', 'stub', 'mode', 'stub')
    ),
    jsonb_build_array(
      jsonb_build_object('title', 'Kaynak 1', 'url', 'https://example.com/source')
    ),
    now()
  FROM public.mind_nodes mn
  WHERE mn.id = 'b5b5b5b5-b5b5-4b5b-8b5b-b5b5b5b5b5b1'
  $$,
  'service_role can record a location_market_research ledger row'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'a5a5a5a5-a5a5-4a5a-8a5a-a5a5a5a5a5a1', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.ai_analyses
    WHERE node_id = 'b5b5b5b5-b5b5-4b5b-8b5b-b5b5b5b5b5b1'
      AND analysis_type = 'location_market_research'
  ),
  1,
  'owner can read their market research ledger row'
);

SELECT is(
  (
    SELECT citations->0->>'url'
    FROM public.ai_analyses
    WHERE node_id = 'b5b5b5b5-b5b5-4b5b-8b5b-b5b5b5b5b5b1'
      AND analysis_type = 'location_market_research'
    LIMIT 1
  ),
  'https://example.com/source',
  'market research citations are stored with the ledger row'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'a5a5a5a5-a5a5-4a5a-8a5a-a5a5a5a5a5a2', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.ai_analyses
    WHERE node_id = 'b5b5b5b5-b5b5-4b5b-8b5b-b5b5b5b5b5b1'
      AND analysis_type = 'location_market_research'
  ),
  0,
  'other users cannot read another workspace market research row'
);

RESET ROLE;

SELECT * FROM finish();

ROLLBACK;

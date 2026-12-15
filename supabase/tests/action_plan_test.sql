-- ============================================================================
-- Test: supabase/tests/action_plan_test.sql
-- Açıklama: FR-AI-05 Projeye dönüştürücü — action_plan_mvp defter kaydı,
--           project_tasks aktarımı ve RLS izolasyonu.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(6);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    'e7e7e7e7-e7e7-4e7e-8e7e-e7e7e7e7e7e1',
    'plan-owner@mindloom.test',
    '{"full_name":"Plan Owner"}'::jsonb
  ),
  (
    'e7e7e7e7-e7e7-4e7e-8e7e-e7e7e7e7e7e2',
    'plan-other@mindloom.test',
    '{"full_name":"Plan Other"}'::jsonb
  );

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'f7f7f7f7-f7f7-4f7f-8f7f-f7f7f7f7f7f1',
  (SELECT id FROM public.workspaces WHERE owner_id = 'e7e7e7e7-e7e7-4e7e-8e7e-e7e7e7e7e7e1' LIMIT 1),
  'e7e7e7e7-e7e7-4e7e-8e7e-e7e7e7e7e7e1',
  'business_idea',
  'MVP planı test fikri',
  'Kadıköyde küçük bir kafe açmak istiyorum.'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ai_analyses_analysis_type_check'
      AND pg_get_constraintdef(oid) LIKE '%action_plan_mvp%'
  ),
  'ai_analyses accepts action_plan_mvp analysis type'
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
    'action_plan_mvp',
    'completed',
    'stub-deterministic',
    'platform_credit',
    900,
    700,
    0,
    'MVP planı özeti',
    jsonb_build_object(
      'summary', 'MVP planı özeti',
      'currency', 'TRY',
      'locale', 'tr'
    ),
    now()
  FROM public.mind_nodes mn
  WHERE mn.id = 'f7f7f7f7-f7f7-4f7f-8f7f-f7f7f7f7f7f1'
  $$,
  'service_role can record an action_plan_mvp ledger row'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'e7e7e7e7-e7e7-4e7e-8e7e-e7e7e7e7e7e1', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT lives_ok(
  $$
  INSERT INTO public.project_tasks (
    workspace_id, node_id, branch_id, title, description_md, priority, estimated_cost_amount, due_date, sort_order
  )
  SELECT
    mn.workspace_id,
    mn.id,
    mn.active_branch_id,
    'Gün 1: Problem görüşmeleri',
    'En az 5 görüşme yap. [plan:test-plan]',
    1,
    0,
    current_date,
    0
  FROM public.mind_nodes mn
  WHERE mn.id = 'f7f7f7f7-f7f7-4f7f-8f7f-f7f7f7f7f7f1'
  $$,
  'owner can import project tasks for their idea'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM public.project_tasks
    WHERE node_id = 'f7f7f7f7-f7f7-4f7f-8f7f-f7f7f7f7f7f1'
  ),
  1,
  'owner can read imported project tasks'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'e7e7e7e7-e7e7-4e7e-8e7e-e7e7e7e7e7e2', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.project_tasks
    WHERE node_id = 'f7f7f7f7-f7f7-4f7f-8f7f-f7f7f7f7f7f1'
  ),
  0,
  'other users cannot read another workspace project tasks'
);

RESET ROLE;

SELECT ok(
  (
    SELECT description_md LIKE '%[plan:test-plan]%'
    FROM public.project_tasks
    WHERE node_id = 'f7f7f7f7-f7f7-4f7f-8f7f-f7f7f7f7f7f1'
    LIMIT 1
  ),
  'imported task keeps the plan marker for idempotency'
);

SELECT * FROM finish();

ROLLBACK;

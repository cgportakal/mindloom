-- ============================================================================
-- Test: supabase/tests/billing_subscription_test.sql
-- Açıklama: P2-1 — billing_subscriptions/billing_events RLS, service-only RPC
--           ve idempotent entitlement güncellemesi.
-- ============================================================================

BEGIN;

SELECT plan(7);

SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.billing_subscriptions'::regclass),
  'billing_subscriptions has RLS enabled'
);

SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.billing_events'::regclass),
  'billing_events has RLS enabled'
);

SELECT ok(
  NOT has_function_privilege(
    'authenticated',
    'public.apply_billing_subscription(text,text,text,uuid,text,text,text,text,text,numeric,timestamptz,boolean,jsonb)',
    'EXECUTE'
  ),
  'authenticated cannot execute apply_billing_subscription'
);

SELECT ok(
  has_function_privilege(
    'service_role',
    'public.apply_billing_subscription(text,text,text,uuid,text,text,text,text,text,numeric,timestamptz,boolean,jsonb)',
    'EXECUTE'
  ),
  'service_role can execute apply_billing_subscription'
);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  'b4b4b4b4-b4b4-4b4b-8b4b-b4b4b4b4b4b4',
  'billing-plan@mindloom.test',
  '{"full_name":"Billing Plan"}'::jsonb
);

SET LOCAL ROLE service_role;

SELECT is(
  public.apply_billing_subscription(
    'stripe',
    'evt_test_1',
    'customer.subscription.created',
    (SELECT id FROM public.workspaces WHERE owner_id = 'b4b4b4b4-b4b4-4b4b-8b4b-b4b4b4b4b4b4' LIMIT 1),
    'sub_test_1',
    'cus_test_1',
    'price_team',
    'team_studio',
    'active',
    50.0000,
    '2027-02-01T00:00:00Z'::timestamptz,
    false,
    '{"ok":true}'::jsonb
  ),
  true,
  'first billing event applies subscription entitlement'
);

SELECT ok(
  (
    SELECT w.plan_tier = 'team_studio'
      AND w.monthly_ai_credit_limit_usd = 50.0000
    FROM public.workspaces w
    WHERE w.owner_id = 'b4b4b4b4-b4b4-4b4b-8b4b-b4b4b4b4b4b4'
  ),
  'workspace plan_tier and monthly credit are updated'
);

SELECT is(
  public.apply_billing_subscription(
    'stripe',
    'evt_test_1',
    'customer.subscription.created',
    (SELECT id FROM public.workspaces WHERE owner_id = 'b4b4b4b4-b4b4-4b4b-8b4b-b4b4b4b4b4b4' LIMIT 1),
    'sub_test_1',
    'cus_test_1',
    'price_team',
    'team_studio',
    'active',
    50.0000,
    '2027-02-01T00:00:00Z'::timestamptz,
    false,
    '{"ok":true}'::jsonb
  ),
  false,
  'duplicate event id is ignored idempotently'
);

RESET ROLE;
SELECT * FROM finish();
ROLLBACK;

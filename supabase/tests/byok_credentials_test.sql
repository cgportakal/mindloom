-- ============================================================================
-- Test: supabase/tests/byok_credentials_test.sql
-- Description:
--   PKG-09 person-scoped BYOK:
--   1. Safe column privileges only; vault_secret_id stays hidden.
--   2. RLS isolates credentials per created_by across workspace members.
--   3. Same provider can be stored by two users in one workspace.
--   4. RPCs require p_workspace_id and verified write access.
--   5. Worker (service_role) resolves the correct owner's key.
--   6. Updating/deleting only affects the caller's own credential + secret.
-- Run: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(20);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    '22222222-2222-4222-8222-222222222222',
    'byok-owner@mindloom.test',
    '{"full_name":"BYOK Owner"}'::jsonb
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    'byok-other@mindloom.test',
    '{"full_name":"BYOK Other"}'::jsonb
  );

SELECT set_config(
  'test.workspace_a',
  (SELECT id::text FROM public.workspaces WHERE owner_id = '22222222-2222-4222-8222-222222222222' LIMIT 1),
  true
);
SELECT set_config(
  'test.workspace_b',
  (SELECT id::text FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
  true
);

SELECT ok(
  has_function_privilege('service_role', 'public.read_user_ai_credential(uuid,text)', 'EXECUTE'),
  'service_role can read decrypted credentials'
);

SELECT ok(
  NOT has_function_privilege('authenticated', 'public.read_user_ai_credential(uuid,text)', 'EXECUTE'),
  'authenticated cannot read decrypted credentials'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.user_ai_credentials', 'SELECT'),
  'authenticated has no table-level SELECT on user_ai_credentials'
);

SELECT ok(
  has_column_privilege('authenticated', 'public.user_ai_credentials', 'provider', 'SELECT')
  AND has_column_privilege('authenticated', 'public.user_ai_credentials', 'masked_hint', 'SELECT')
  AND NOT has_column_privilege('authenticated', 'public.user_ai_credentials', 'vault_secret_id', 'SELECT'),
  'authenticated can read safe BYOK columns but not vault_secret_id'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.user_ai_credentials', 'INSERT')
  AND NOT has_table_privilege('authenticated', 'public.user_ai_credentials', 'UPDATE')
  AND NOT has_table_privilege('authenticated', 'public.user_ai_credentials', 'DELETE'),
  'authenticated cannot mutate user_ai_credentials directly'
);

SELECT ok(
  has_function_privilege(
    'authenticated',
    'public.save_ai_credential(uuid,text,text,text,text)',
    'EXECUTE'
  )
  AND has_function_privilege(
    'authenticated',
    'public.delete_ai_credential(uuid,text)',
    'EXECUTE'
  ),
  'authenticated can call the workspace-scoped BYOK RPCs'
);

SELECT ok(
  NOT has_function_privilege(
    'anon',
    'public.save_ai_credential(uuid,text,text,text,text)',
    'EXECUTE'
  ),
  'anon cannot call the BYOK save RPC'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT public.save_ai_credential(
  current_setting('test.workspace_a')::uuid,
  'gemini',
  'test-key-1234567890abcd',
  'Personal',
  'gemini-3.5-flash-lite'
);

RESET ROLE;

SELECT is(
  (
    SELECT masked_hint
    FROM public.user_ai_credentials
    WHERE provider = 'gemini'
      AND created_by = '22222222-2222-4222-8222-222222222222'
  ),
  '****abcd',
  'only the masked hint is stored in the table'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM public.user_ai_credentials
    WHERE created_by = '22222222-2222-4222-8222-222222222222'
  ),
  1,
  'credential row is created for the owner'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  (SELECT count(provider)::int FROM public.user_ai_credentials),
  0,
  'another user cannot see the owner BYOK row'
);

SELECT throws_ok(
  $$
    SELECT public.save_ai_credential(
      current_setting('test.workspace_a')::uuid,
      'gemini',
      'intruder-key-1234567890',
      'Intruder',
      null
    )
  $$,
  'P0001',
  'WORKSPACE_FORBIDDEN',
  'non-members cannot write BYOK credentials to a workspace'
);

RESET ROLE;

INSERT INTO public.workspace_members (workspace_id, user_id, role)
VALUES (current_setting('test.workspace_a')::uuid, '11111111-1111-4111-8111-111111111111', 'editor');

SET LOCAL ROLE authenticated;

SELECT is(
  (SELECT count(provider)::int FROM public.user_ai_credentials),
  0,
  'a workspace member still cannot see another users BYOK row'
);

SELECT public.save_ai_credential(
  current_setting('test.workspace_a')::uuid,
  'gemini',
  'other-key-0987654321wxyz',
  'Editor Personal',
  null
);

RESET ROLE;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.user_ai_credentials
    WHERE workspace_id = current_setting('test.workspace_a')::uuid
      AND provider = 'gemini'
  ),
  2,
  'two users can store the same provider in one workspace under person-scoped uniqueness'
);

SET LOCAL ROLE authenticated;

SELECT is(
  (SELECT count(provider)::int FROM public.user_ai_credentials),
  1,
  'RLS returns only the signed-in users own BYOK row'
);

RESET ROLE;

SELECT set_config('request.jwt.claims', '', true);
SET LOCAL ROLE service_role;

SELECT is(
  (
    SELECT api_key
    FROM public.read_user_ai_credential(
      '11111111-1111-4111-8111-111111111111',
      'gemini'
    )
  ),
  'other-key-0987654321wxyz',
  'service_role resolves the correct users key when provider rows share a workspace'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT public.delete_ai_credential(current_setting('test.workspace_a')::uuid, 'gemini');

RESET ROLE;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.user_ai_credentials
    WHERE created_by = '22222222-2222-4222-8222-222222222222'
      AND provider = 'gemini'
  ),
  1,
  'deleting own credential leaves another users same-provider row intact'
);

SELECT is(
  (
    (SELECT count(*)::int FROM public.user_ai_credentials
      WHERE created_by = '11111111-1111-4111-8111-111111111111')
    + (SELECT count(*)::int FROM vault.secrets
      WHERE name = 'mindloom:gemini:11111111-1111-4111-8111-111111111111')
  ),
  0,
  'deleting removes the caller row and its vault secret'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT public.save_ai_credential(
  current_setting('test.workspace_a')::uuid,
  'gemini',
  'owner-updated-key-1234wxyz',
  'Updated',
  null
);

RESET ROLE;

SELECT is(
  (
    SELECT masked_hint
    FROM public.user_ai_credentials
    WHERE created_by = '22222222-2222-4222-8222-222222222222'
      AND provider = 'gemini'
  ),
  '****wxyz',
  'saving again updates only the caller existing provider row'
);

SET LOCAL ROLE authenticated;

SELECT throws_ok(
  $$
    SELECT public.delete_ai_credential(
      current_setting('test.workspace_b')::uuid,
      'gemini'
    )
  $$,
  'P0001',
  'WORKSPACE_FORBIDDEN',
  'deleting with a workspace the caller cannot write returns WORKSPACE_FORBIDDEN'
);

SELECT public.delete_ai_credential(current_setting('test.workspace_a')::uuid, 'gemini');

RESET ROLE;

SELECT is(
  (
    (SELECT count(*)::int FROM public.user_ai_credentials
      WHERE created_by = '22222222-2222-4222-8222-222222222222')
    + (SELECT count(*)::int FROM vault.secrets
      WHERE name = 'mindloom:gemini:22222222-2222-4222-8222-222222222222')
  ),
  0,
  'owner delete removes both the row and the vault secret'
);

SELECT * FROM finish();

ROLLBACK;

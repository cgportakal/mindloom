-- ============================================================================
-- Test: supabase/tests/p1_sql_security_test.sql
-- Description: P1-1b security regressions:
--   - Atomic Telegram link challenge consumption.
--   - BYOK table/column grants and person-scoped write/delete RPC behavior.
-- Run: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(19);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    '33333333-3333-4333-8333-333333333333',
    'p1-owner@mindloom.test',
    '{"full_name":"P1 Owner"}'::jsonb
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    'p1-editor@mindloom.test',
    '{"full_name":"P1 Editor"}'::jsonb
  );

SELECT set_config(
  'test.p1_owner_workspace',
  (SELECT id::text FROM public.workspaces WHERE owner_id = '33333333-3333-4333-8333-333333333333' LIMIT 1),
  true
);

INSERT INTO public.external_identity_link_challenges (
  id, workspace_id, user_id, channel, external_user_id, challenge_code_hash, expires_at
)
SELECT
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  w.id,
  w.owner_id,
  'telegram',
  '',
  'hash-atomic-1',
  now() + interval '10 minutes'
FROM public.workspaces w
WHERE w.owner_id = '33333333-3333-4333-8333-333333333333'
LIMIT 1;

INSERT INTO public.external_identity_link_challenges (
  id, workspace_id, user_id, channel, external_user_id, challenge_code_hash, expires_at
)
SELECT
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc2',
  w.id,
  w.owner_id,
  'whatsapp',
  '',
  'hash-expired',
  now() - interval '1 minute'
FROM public.workspaces w
WHERE w.owner_id = '33333333-3333-4333-8333-333333333333'
LIMIT 1;

SELECT ok(
  has_function_privilege(
    'service_role',
    'public.consume_link_challenge(text,text,text,text)',
    'EXECUTE'
  ),
  'service_role can consume link challenges'
);

SELECT ok(
  NOT has_function_privilege(
    'authenticated',
    'public.consume_link_challenge(text,text,text,text)',
    'EXECUTE'
  ),
  'authenticated cannot consume link challenges'
);

SELECT ok(
  NOT has_function_privilege(
    'anon',
    'public.consume_link_challenge(text,text,text,text)',
    'EXECUTE'
  ),
  'anon cannot consume link challenges'
);

SET LOCAL ROLE service_role;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.consume_link_challenge(
      'telegram',
      'hash-atomic-1',
      'chat-42',
      'tg_user'
    )
  ),
  1,
  'first consume of an active challenge returns its row'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM public.consume_link_challenge(
      'telegram',
      'hash-atomic-1',
      'chat-42',
      'tg_user'
    )
  ),
  0,
  'second consume of the same challenge returns no row'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM public.consume_link_challenge(
      'whatsapp',
      'hash-expired',
      'chat-43',
      null
    )
  ),
  0,
  'expired challenges cannot be consumed'
);

RESET ROLE;

SELECT ok(
  (
    SELECT consumed_at IS NOT NULL
    FROM public.external_identity_link_challenges
    WHERE id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'
  ),
  'consuming a challenge sets consumed_at'
);

SELECT is(
  (
    SELECT external_user_id
    FROM public.external_identity_link_challenges
    WHERE id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'
  ),
  'chat-42',
  'consuming a challenge stores the external user id'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.user_ai_credentials', 'INSERT'),
  'authenticated cannot insert directly into user_ai_credentials'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.user_ai_credentials', 'UPDATE'),
  'authenticated cannot update directly into user_ai_credentials'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.user_ai_credentials', 'DELETE'),
  'authenticated cannot delete directly from user_ai_credentials'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.user_ai_credentials', 'SELECT'),
  'authenticated has no table-level SELECT on user_ai_credentials'
);

SELECT ok(
  has_column_privilege('authenticated', 'public.user_ai_credentials', 'provider', 'SELECT')
  AND NOT has_column_privilege('authenticated', 'public.user_ai_credentials', 'vault_secret_id', 'SELECT'),
  'authenticated reads safe BYOK metadata columns only'
);

DELETE FROM public.workspaces
WHERE owner_id = '44444444-4444-4444-8444-444444444444';

INSERT INTO public.workspace_members (workspace_id, user_id, role)
SELECT w.id, '44444444-4444-4444-8444-444444444444', 'editor'
FROM public.workspaces w
WHERE w.owner_id = '33333333-3333-4333-8333-333333333333'
LIMIT 1;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '33333333-3333-4333-8333-333333333333', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT public.save_ai_credential(
  current_setting('test.p1_owner_workspace')::uuid,
  'gemini',
  'owner-key-1234567890abcd',
  'Owner',
  'gemini-3.5-flash-lite'
);

RESET ROLE;

SELECT is(
  (
    SELECT created_by::text
    FROM public.user_ai_credentials
    WHERE provider = 'gemini'
      AND created_by = '33333333-3333-4333-8333-333333333333'
  ),
  '33333333-3333-4333-8333-333333333333',
  'workspace owner creates a credential scoped to created_by'
);

SELECT is(
  (
    SELECT masked_hint
    FROM public.user_ai_credentials
    WHERE provider = 'gemini'
      AND created_by = '33333333-3333-4333-8333-333333333333'
  ),
  '****abcd',
  'only the masked hint is stored in the table'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '44444444-4444-4444-8444-444444444444', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT public.save_ai_credential(
  current_setting('test.p1_owner_workspace')::uuid,
  'gemini',
  'editor-key-1234567890wxyz',
  'Editor',
  null
);

RESET ROLE;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.user_ai_credentials
    WHERE provider = 'gemini'
  ),
  2,
  'an editor stores their own same-provider credential without overwriting the owner'
);

SET LOCAL ROLE authenticated;

SELECT public.delete_ai_credential(current_setting('test.p1_owner_workspace')::uuid, 'gemini');

RESET ROLE;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.user_ai_credentials
    WHERE provider = 'gemini'
  ),
  1,
  'editor delete removes only the editors own credential'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '33333333-3333-4333-8333-333333333333', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT public.save_ai_credential(
  current_setting('test.p1_owner_workspace')::uuid,
  'gemini',
  'owner-key-updated-567890wxyz',
  'Owner Updated',
  null
);

RESET ROLE;

SELECT set_config('request.jwt.claims', '', true);

SET LOCAL ROLE service_role;

SELECT is(
  (
    SELECT api_key
    FROM public.read_user_ai_credential(
      '33333333-3333-4333-8333-333333333333',
      'gemini'
    )
  ),
  'owner-key-updated-567890wxyz',
  'the owner can update their own credential'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '33333333-3333-4333-8333-333333333333', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT public.delete_ai_credential(current_setting('test.p1_owner_workspace')::uuid, 'gemini');

RESET ROLE;

SELECT is(
  (
    (SELECT count(*)::int FROM public.user_ai_credentials WHERE provider = 'gemini')
    + (
      SELECT count(*)::int
      FROM vault.secrets
      WHERE name = 'mindloom:gemini:33333333-3333-4333-8333-333333333333'
    )
  ),
  0,
  'workspace owner deletes their credential and its vault secret'
);

SELECT * FROM finish();

ROLLBACK;

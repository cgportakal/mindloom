-- ============================================================================
-- Test: supabase/tests/vault_pin_test.sql
-- Açıklama: FR-SEC-02 Gizli Kasa PIN akışı — kolon yetkileri, bcrypt PIN
--           belirleme/doğrulama, 5 hatalı denemede kilit ve FR-SEC-03 uyumlu
--           Vault düğümünde allow_ai_processing=false zorlaması.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(14);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1',
    'vault-owner@mindloom.test',
    '{"full_name":"Vault Owner"}'::jsonb
  );

SELECT ok(
  NOT has_column_privilege('authenticated', 'public.profiles', 'vault_pin_hash', 'SELECT'),
  'authenticated cannot read profiles.vault_pin_hash'
);

SELECT ok(
  NOT has_column_privilege('authenticated', 'public.profiles', 'vault_pin_failed_attempts', 'UPDATE'),
  'authenticated cannot update vault PIN attempt counters directly'
);

SELECT ok(
  NOT has_function_privilege('anon', 'public.set_vault_pin(text,text)', 'EXECUTE'),
  'anon cannot execute set_vault_pin'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  public.has_vault_pin(),
  false,
  'new user has no vault PIN yet'
);

SELECT lives_ok(
  $$ SELECT public.set_vault_pin('2468', null) $$,
  'user can set a new vault PIN'
);

SELECT is(
  public.has_vault_pin(),
  true,
  'vault PIN status is true after setup'
);

SELECT is(
  public.verify_vault_pin('2468'),
  true,
  'correct PIN verifies successfully'
);

SELECT is(
  public.verify_vault_pin('0000'),
  false,
  'wrong PIN returns false'
);

SELECT throws_ok(
  $$ SELECT public.set_vault_pin('1357', '9999') $$,
  'INVALID_CURRENT_PIN',
  'changing an existing PIN requires the current PIN'
);

SELECT is(
  public.verify_vault_pin('2468'),
  true,
  'successful verification resets failed attempt state'
);

-- 5 hatalı deneme: dördü normal false, beşincisi kilidi açar.
DO $$
DECLARE
  v_attempt integer;
BEGIN
  FOR v_attempt IN 1..5 LOOP
    PERFORM public.verify_vault_pin('9999');
  END LOOP;
END;
$$;

SELECT is(
  public.verify_vault_pin('2468'),
  false,
  'correct PIN is rejected while locked after 5 failed attempts'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md, is_vault, allow_ai_processing
)
VALUES (
  'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
  (SELECT id FROM public.workspaces WHERE owner_id = 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1' LIMIT 1),
  'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1',
  'quick_thought',
  'Gizli kasa testi',
  'Hassas içerik',
  true,
  true
);

SELECT is(
  (
    SELECT allow_ai_processing
    FROM public.mind_nodes
    WHERE id = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1'
  ),
  false,
  'vault insert forces allow_ai_processing to false'
);

UPDATE public.mind_nodes
SET allow_ai_processing = true
WHERE id = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1';

SELECT is(
  (
    SELECT allow_ai_processing
    FROM public.mind_nodes
    WHERE id = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1'
  ),
  false,
  'vault update keeps allow_ai_processing false'
);

RESET ROLE;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.profiles
    WHERE id = 'd1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1'
        AND vault_pin_locked_until IS NOT NULL
  ),
  1,
  'failed PIN attempts set a temporary lock window'
);

SELECT * FROM finish();

ROLLBACK;

-- ============================================================================
-- Test: supabase/tests/byok_credentials_test.sql
-- Açıklama:
--   FR-AI-01 dilim 2b — BYOK:
--   1. Kullanıcı kendi anahtarını Vault'a yazar; tabloda yalnızca maskeli ipucu.
--   2. Aynı çalışma alanındaki başka kullanıcı satırı göremez.
--   3. Worker (service_role) çözülmüş anahtarı okuyabilir.
--   4. Güncelleme anahtarı değiştirir.
--   5. Silme hem satırı hem Vault kaydını temizler.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(8);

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

SELECT ok(
  has_function_privilege('service_role', 'public.read_user_ai_credential(uuid,text)', 'EXECUTE'),
  'service_role can read decrypted credentials'
);

SELECT ok(
  NOT has_function_privilege('authenticated', 'public.read_user_ai_credential(uuid,text)', 'EXECUTE'),
  'authenticated cannot read decrypted credentials'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT public.save_ai_credential('gemini', 'test-key-1234567890abcd', 'Personal', 'gemini-3.5-flash-lite');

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
  (SELECT count(*)::int FROM public.user_ai_credentials),
  0,
  'other users cannot see the BYOK row'
);

RESET ROLE;

SELECT set_config('request.jwt.claims', '', true);

SET LOCAL ROLE service_role;

SELECT is(
  (
    SELECT api_key
    FROM public.read_user_ai_credential(
      '22222222-2222-4222-8222-222222222222',
      'gemini'
    )
  ),
  'test-key-1234567890abcd',
  'service_role resolves the stored key'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT public.save_ai_credential('gemini', 'second-key-0987654321wxyz', 'Updated', null);

RESET ROLE;

SELECT set_config('request.jwt.claims', '', true);

SET LOCAL ROLE service_role;

SELECT is(
  (
    SELECT api_key
    FROM public.read_user_ai_credential(
      '22222222-2222-4222-8222-222222222222',
      'gemini'
    )
  ),
  'second-key-0987654321wxyz',
  'saving again replaces the key in place'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT public.delete_ai_credential('gemini');

RESET ROLE;

SELECT is(
  (
    (SELECT count(*)::int FROM public.user_ai_credentials
      WHERE created_by = '22222222-2222-4222-8222-222222222222')
    + (SELECT count(*)::int FROM vault.secrets
      WHERE name = 'mindloom:gemini:22222222-2222-4222-8222-222222222222')
  ),
  0,
  'deleting removes both the row and the vault secret'
);

SELECT * FROM finish();

ROLLBACK;

-- ============================================================================
-- Test: supabase/tests/push_tokens_test.sql
-- Açıklama: Push token tablosunun kullanıcı izolasyonu ve sahiplik RLS'i.
-- ============================================================================

BEGIN;

SELECT plan(4);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'push-owner-a@mindloom.test', '{"full_name":"Push A"}'::jsonb),
  ('22222222-2222-4222-8222-222222222222', 'push-owner-b@mindloom.test', '{"full_name":"Push B"}'::jsonb);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
  true
);
SET LOCAL ROLE authenticated;

INSERT INTO public.push_tokens (user_id, expo_push_token, platform, device_name)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]',
  'android',
  'Test cihaz'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.push_tokens
    WHERE expo_push_token = 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]'$$,
  ARRAY[1],
  'owner can read own push token'
);

RESET ROLE;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
  true
);
SET LOCAL ROLE authenticated;

SELECT results_eq(
  $$SELECT count(*)::int FROM public.push_tokens$$,
  ARRAY[0],
  'other user cannot read push tokens'
);

SELECT throws_ok(
  $$INSERT INTO public.push_tokens (user_id, expo_push_token)
    VALUES ('11111111-1111-4111-8111-111111111111', 'ExponentPushToken[bbbbbbbbbbbbbbbbbbbbbb]')$$,
  '42501',
  NULL,
  'other user cannot insert a token for someone else'
);

RESET ROLE;
SELECT set_config('request.jwt.claims', '', true);
SET LOCAL ROLE anon;

SELECT results_eq(
  $$SELECT count(*)::int FROM public.push_tokens$$,
  ARRAY[0],
  'anonymous cannot read push tokens'
);

RESET ROLE;
SELECT * FROM finish();
ROLLBACK;

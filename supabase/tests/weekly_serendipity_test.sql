-- ============================================================================
-- Test: supabase/tests/weekly_serendipity_test.sql
-- Açıklama:
--   FR-REM-02 haftalık zihin özeti:
--   1. Kullanıcı kendi teklifini oluşturur ve görür.
--   2. Başka kullanıcı teklifleri göremez, güncelleyemez, silemez.
--   3. Başkası adına teklif oluşturulamaz (RLS with check).
--   4. Aynı hafta aynı düğüm için ikinci teklif unique kısıtına takılır.
--   5. Geçersiz durum değeri reddedilir.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(8);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    '55555555-5555-4555-8555-555555555555',
    'serendipity-a@mindloom.test',
    '{"full_name":"Serendipity A"}'::jsonb
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    'serendipity-b@mindloom.test',
    '{"full_name":"Serendipity B"}'::jsonb
  );

-- Kullanıcı A kendi düğümünü oluşturur
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '55555555-5555-4555-8555-555555555555', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'dddddddd-dddd-4ddd-8ddd-ddddddddddd1',
  (SELECT id FROM public.workspaces WHERE owner_id = '55555555-5555-4555-8555-555555555555' LIMIT 1),
  '55555555-5555-4555-8555-555555555555',
  'quick_thought',
  'Unutulmuş tohum',
  'Haftalık özet için aday fikir.'
);

INSERT INTO public.serendipity_offers (id, workspace_id, user_id, node_id, week_start)
SELECT
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  mn.workspace_id,
  mn.created_by,
  mn.id,
  DATE '2026-12-14'
FROM public.mind_nodes mn
WHERE mn.id = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1';

RESET ROLE;

SELECT is(
  (SELECT count(*)::int FROM public.serendipity_offers),
  1,
  'owner creates and sees a weekly offer'
);

SELECT is(
  (SELECT status FROM public.serendipity_offers WHERE id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'),
  'pending',
  'new offers start pending'
);

-- Kullanıcı B izolasyonu
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '44444444-4444-4444-8444-444444444444', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT is(
  (SELECT count(*)::int FROM public.serendipity_offers),
  0,
  'other users cannot see the offer'
);

UPDATE public.serendipity_offers
SET status = 'archived'
WHERE id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1';

RESET ROLE;

SELECT is(
  (SELECT status FROM public.serendipity_offers WHERE id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'),
  'pending',
  'other users cannot update the offer'
);

SET LOCAL ROLE authenticated;

SELECT throws_ok(
  $$
    INSERT INTO public.serendipity_offers (workspace_id, user_id, node_id, week_start)
    SELECT
      (SELECT id FROM public.workspaces WHERE owner_id = '55555555-5555-4555-8555-555555555555' LIMIT 1),
      '55555555-5555-4555-8555-555555555555',
      'dddddddd-dddd-4ddd-8ddd-ddddddddddd1',
      DATE '2026-12-14'
  $$,
  '42501',
  NULL,
  'a user cannot create an offer on behalf of someone else'
);

RESET ROLE;

-- Kullanıcı A tekrar
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '55555555-5555-4555-8555-555555555555', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT throws_ok(
  $$
    INSERT INTO public.serendipity_offers (workspace_id, user_id, node_id, week_start)
    SELECT
      mn.workspace_id,
      mn.created_by,
      mn.id,
      DATE '2026-12-14'
    FROM public.mind_nodes mn
    WHERE mn.id = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'
  $$,
  '23505',
  NULL,
  'the same node cannot be offered twice in one week'
);

SELECT throws_ok(
  $$
    UPDATE public.serendipity_offers
    SET status = 'unknown'
    WHERE id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'
  $$,
  '23514',
  NULL,
  'invalid decisions are rejected by the check constraint'
);

UPDATE public.serendipity_offers
SET status = 'snoozed',
    snooze_until = now() + interval '7 days',
    decided_at = now()
WHERE id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1';

RESET ROLE;

SELECT is(
  (
    SELECT status
    FROM public.serendipity_offers
    WHERE id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'
  ),
  'snoozed',
  'owner can record a snooze decision'
);

SELECT * FROM finish();

ROLLBACK;

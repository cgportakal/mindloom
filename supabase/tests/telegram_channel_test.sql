-- ============================================================================
-- Test: supabase/tests/telegram_channel_test.sql
-- Açıklama:
--   Kanal yakalama hattı:
--   1. Kimlik doğrulama yalnızca server-side yapılabilir (istemci is_verified yazamaz).
--   2. Medya kuyruğu RPC'si yalnızca service_role'e açıktır.
--   3. RPC, ek için bir media_processing işi üretir.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(4);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  '99999999-9999-4999-8999-999999999999',
  'telegram-owner@mindloom.test',
  '{"full_name":"Telegram Owner"}'::jsonb
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '99999999-9999-4999-8999-999999999999', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'acacacac-acac-4cac-8cac-acacacacaca1',
  (SELECT id FROM public.workspaces WHERE owner_id = '99999999-9999-4999-8999-999999999999' LIMIT 1),
  '99999999-9999-4999-8999-999999999999',
  'quick_thought',
  'Bot fikri',
  'Telegram kanalindan gelen fikir.'
);

INSERT INTO public.timeline_entries (
  id, workspace_id, node_id, created_by, entry_type, body_md, client_mutation_id
)
SELECT
  'adadadad-adad-4dad-8dad-adadadadada1',
  mn.workspace_id,
  mn.id,
  mn.created_by,
  'image_capture',
  '',
  'tg:test:1:entry'
FROM public.mind_nodes mn
WHERE mn.id = 'acacacac-acac-4cac-8cac-acacacacaca1';

INSERT INTO public.attachments (
  id, workspace_id, node_id, timeline_entry_id, uploaded_by,
  bucket_id, storage_path, mime_type, file_size_bytes
)
SELECT
  'aeaeaeae-aeae-4eae-8eae-aeaeaeaeaea1',
  mn.workspace_id,
  mn.id,
  'adadadad-adad-4dad-8dad-adadadadada1',
  mn.created_by,
  'visual-captures',
  mn.workspace_id || '/' || mn.id || '/tg-test.png',
  'image/png',
  1024
FROM public.mind_nodes mn
WHERE mn.id = 'acacacac-acac-4cac-8cac-acacacacaca1';

SELECT throws_ok(
  $$
    INSERT INTO public.external_identities (
      workspace_id, user_id, channel, external_user_id, is_verified
    )
    SELECT
      mn.workspace_id,
      mn.created_by,
      'telegram',
      '123456',
      true
    FROM public.mind_nodes mn
    WHERE mn.id = 'acacacac-acac-4cac-8cac-acacacacaca1'
  $$,
  '42501',
  NULL,
  'authenticated cannot mark an external identity as verified'
);

RESET ROLE;

SELECT ok(
  has_function_privilege('service_role', 'public.enqueue_media_processing(uuid)', 'EXECUTE'),
  'service_role can enqueue media processing'
);

SELECT ok(
  NOT has_function_privilege('authenticated', 'public.enqueue_media_processing(uuid)', 'EXECUTE'),
  'authenticated cannot enqueue media processing'
);

CREATE TEMP TABLE media_queue_baseline AS
SELECT count(*)::int AS total FROM pgmq.q_media_processing;

SET LOCAL ROLE service_role;

SELECT public.enqueue_media_processing('aeaeaeae-aeae-4eae-8eae-aeaeaeaeaea1');

RESET ROLE;

SELECT is(
  (SELECT count(*)::int FROM pgmq.q_media_processing) - (SELECT total FROM media_queue_baseline),
  1,
  'service_role enqueues exactly one media job for the attachment'
);

SELECT * FROM finish();

ROLLBACK;

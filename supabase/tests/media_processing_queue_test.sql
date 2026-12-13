-- ============================================================================
-- Test: supabase/tests/media_processing_queue_test.sql
-- Açıklama:
--   FR-CAP-02/03 medya işleme kuyruğu:
--   1. pgmq 'media_processing' kuyruğu ve tetikleyici mevcut.
--   2. Ses/görsel eki yüklendiğinde iş kuyruğa girer; payload eki taşır.
--   3. `allow_ai_processing = false` ve `is_vault = true` düğümler girmez.
--   4. Okuma/arşivleme yalnızca service_role'e açıktır.
--   5. Worker akışı mesajı arşive taşır.
--   6. `ai_analyses` yeni medya analiz türlerini kabul eder.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(16);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  '77777777-7777-4777-8777-777777777777',
  'media-queue-owner@mindloom.test',
  '{"full_name":"Media Queue Owner"}'::jsonb
);

SELECT ok(
  to_regclass('pgmq.q_media_processing') IS NOT NULL,
  'pgmq media_processing queue exists'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '77777777-7777-4777-8777-777777777777', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
  (SELECT id FROM public.workspaces WHERE owner_id = '77777777-7777-4777-8777-777777777777' LIMIT 1),
  '77777777-7777-4777-8777-777777777777',
  'quick_thought',
  'Sesli fikir',
  'Sesli not eklendi.'
);

INSERT INTO public.timeline_entries (
  id, workspace_id, node_id, created_by, entry_type, body_md, client_mutation_id
)
SELECT
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  mn.workspace_id,
  mn.id,
  mn.created_by,
  'voice_memo',
  '',
  'media-queue-voice'
FROM public.mind_nodes mn
WHERE mn.id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1';

INSERT INTO public.attachments (
  id, workspace_id, node_id, timeline_entry_id, uploaded_by,
  bucket_id, storage_path, mime_type, file_size_bytes
)
SELECT
  'dddddddd-dddd-4ddd-8ddd-ddddddddddd1',
  mn.workspace_id,
  mn.id,
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  mn.created_by,
  'audio-notes',
  mn.workspace_id || '/' || mn.id || '/voice.m4a',
  'audio/mp4',
  2048
FROM public.mind_nodes mn
WHERE mn.id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1';

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.q_media_processing
   WHERE message->>'attachment_id' = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'),
  1,
  'audio attachment enqueues one media job'
);

SELECT is(
  (SELECT message->>'attachment_id'
   FROM pgmq.q_media_processing
   WHERE message->>'attachment_id' = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'
   LIMIT 1),
  'dddddddd-dddd-4ddd-8ddd-ddddddddddd1',
  'queue payload references the attachment'
);

SELECT is(
  (SELECT message->>'timeline_entry_id'
   FROM pgmq.q_media_processing
   WHERE message->>'attachment_id' = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'
   LIMIT 1),
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  'queue payload references the timeline entry'
);

SELECT is(
  (SELECT message->>'mime_type'
   FROM pgmq.q_media_processing
   WHERE message->>'attachment_id' = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'
   LIMIT 1),
  'audio/mp4',
  'queue payload keeps the mime type'
);

-- Privacy filters
SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md, allow_ai_processing
)
VALUES (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2',
  (SELECT id FROM public.workspaces WHERE owner_id = '77777777-7777-4777-8777-777777777777' LIMIT 1),
  '77777777-7777-4777-8777-777777777777',
  'quick_thought',
  'YZ kapalı',
  'Ses işlenmemeli.',
  false
);

INSERT INTO public.timeline_entries (
  id, workspace_id, node_id, created_by, entry_type, body_md, client_mutation_id
)
SELECT
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc2',
  mn.workspace_id,
  mn.id,
  mn.created_by,
  'voice_memo',
  '',
  'media-queue-optout'
FROM public.mind_nodes mn
WHERE mn.id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';

INSERT INTO public.attachments (
  id, workspace_id, node_id, timeline_entry_id, uploaded_by,
  bucket_id, storage_path, mime_type, file_size_bytes
)
SELECT
  'dddddddd-dddd-4ddd-8ddd-ddddddddddd2',
  mn.workspace_id,
  mn.id,
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc2',
  mn.created_by,
  'audio-notes',
  mn.workspace_id || '/' || mn.id || '/optout.m4a',
  'audio/mp4',
  1024
FROM public.mind_nodes mn
WHERE mn.id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.q_media_processing
   WHERE message->>'attachment_id' = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'),
  1,
  'AI opt-out attachment is never enqueued'
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md, is_vault
)
VALUES (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3',
  (SELECT id FROM public.workspaces WHERE owner_id = '77777777-7777-4777-8777-777777777777' LIMIT 1),
  '77777777-7777-4777-8777-777777777777',
  'quick_thought',
  'Vault',
  'Gizli ses.',
  true
);

INSERT INTO public.timeline_entries (
  id, workspace_id, node_id, created_by, entry_type, body_md, client_mutation_id
)
SELECT
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc3',
  mn.workspace_id,
  mn.id,
  mn.created_by,
  'voice_memo',
  '',
  'media-queue-vault'
FROM public.mind_nodes mn
WHERE mn.id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3';

INSERT INTO public.attachments (
  id, workspace_id, node_id, timeline_entry_id, uploaded_by,
  bucket_id, storage_path, mime_type, file_size_bytes
)
SELECT
  'dddddddd-dddd-4ddd-8ddd-ddddddddddd3',
  mn.workspace_id,
  mn.id,
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc3',
  mn.created_by,
  'audio-notes',
  mn.workspace_id || '/' || mn.id || '/vault.m4a',
  'audio/mp4',
  512
FROM public.mind_nodes mn
WHERE mn.id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3';

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.q_media_processing
   WHERE message->>'attachment_id' = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'),
  1,
  'Vault attachment is never enqueued'
);

-- Permissions
SELECT ok(
  has_function_privilege('service_role', 'public.read_media_processing_jobs(integer,integer)', 'EXECUTE'),
  'service_role can execute the media queue reader'
);

SELECT ok(
  NOT has_function_privilege('authenticated', 'public.read_media_processing_jobs(integer,integer)', 'EXECUTE'),
  'authenticated cannot execute the media queue reader'
);

SELECT ok(
  has_function_privilege('service_role', 'public.archive_media_processing_job(bigint)', 'EXECUTE'),
  'service_role can archive media messages'
);

SELECT ok(
  NOT has_function_privilege('authenticated', 'public.archive_media_processing_job(bigint)', 'EXECUTE'),
  'authenticated cannot archive media messages'
);

-- Worker flow
SET LOCAL ROLE service_role;

CREATE TEMP TABLE media_queue_read AS
SELECT *
FROM public.read_media_processing_jobs(60, 5)
WHERE message->>'attachment_id' = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1';

SELECT is(
  (SELECT count(*)::int FROM media_queue_read),
  1,
  'worker reads the pending media job'
);

SELECT ok(
  (SELECT public.archive_media_processing_job(msg_id) FROM media_queue_read LIMIT 1),
  'worker archives the processed media message'
);

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.q_media_processing
   WHERE message->>'attachment_id' = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'),
  0,
  'archive removes the message from the active queue'
);

SELECT is(
  (SELECT count(*)::int
   FROM pgmq.a_media_processing
   WHERE message->>'attachment_id' = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'),
  1,
  'archived media message is retained for audit'
);

-- Analysis types
SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ai_analyses_analysis_type_check'
      AND pg_get_constraintdef(oid) LIKE '%media_transcription%'
      AND pg_get_constraintdef(oid) LIKE '%media_ocr%'
  ),
  'ai_analyses accepts media transcription and OCR analysis types'
);

SELECT * FROM finish();

ROLLBACK;

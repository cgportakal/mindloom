-- ============================================================================
-- Test: supabase/tests/video_captures_test.sql
-- Açıklama:
--   1. `video-captures` bucket'ı private, 50 MB limitli ve video MIME'larına açık.
--   2. `attachments` bucket kontrolü `video-captures` kabul eder.
--   3. `timeline_entries` `video_capture` türünü kabul eder.
--   4. Ek yüklendiğinde `media_processing` kuyruğu video işini üretir.
--   5. Storage politikaları `video-captures` bucket'ını kapsar.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(11);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  '77777777-7777-4777-8777-777777777771',
  'video-owner@mindloom.test',
  '{"full_name":"Video Owner"}'::jsonb
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM storage.buckets b
    WHERE b.id = 'video-captures' AND b.public = false
  ),
  'video-captures bucket exists and is private'
);

SELECT is(
  (SELECT file_size_limit FROM storage.buckets WHERE id = 'video-captures'),
  52428800::bigint,
  'video-captures bucket enforces the 50 MB limit'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM storage.buckets b
    WHERE b.id = 'video-captures'
      AND b.allowed_mime_types @> ARRAY['video/mp4']::text[]
      AND b.allowed_mime_types @> ARRAY['video/webm']::text[]
      AND b.allowed_mime_types @> ARRAY['video/quicktime']::text[]
      AND b.allowed_mime_types @> ARRAY['video/x-m4v']::text[]
  ),
  'video-captures bucket allows video MIME types'
);

SET LOCAL ROLE authenticated;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '77777777-7777-4777-8777-777777777771', 'role', 'authenticated')::text,
  true
);

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  (SELECT id FROM public.workspaces WHERE owner_id = '77777777-7777-4777-8777-777777777771' LIMIT 1),
  '77777777-7777-4777-8777-777777777771',
  'quick_thought',
  'Video fikri',
  'Video notu incelenecek.'
);

INSERT INTO public.timeline_entries (
  id, workspace_id, node_id, created_by, entry_type, body_md, client_mutation_id
)
SELECT
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc2',
  mn.workspace_id,
  mn.id,
  mn.created_by,
  'video_capture',
  '',
  'video-captures-entry'
FROM public.mind_nodes mn
WHERE mn.id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1';

SELECT ok(
  EXISTS (
    SELECT 1
    FROM public.timeline_entries
    WHERE id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2'
      AND entry_type = 'video_capture'
  ),
  'timeline_entries accepts video_capture'
);

INSERT INTO public.attachments (
  id, workspace_id, node_id, timeline_entry_id, uploaded_by,
  bucket_id, storage_path, mime_type, original_file_name, file_size_bytes
)
SELECT
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc3',
  mn.workspace_id,
  mn.id,
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc2',
  mn.created_by,
  'video-captures',
  mn.workspace_id || '/' || mn.id || '/klip.mp4',
  'video/mp4',
  'Tatil klibi.mp4',
  4096
FROM public.mind_nodes mn
WHERE mn.id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1';

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM public.attachments
   WHERE id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3'
     AND bucket_id = 'video-captures'),
  1,
  'attachments accepts the video-captures bucket'
);

SELECT is(
  (SELECT message->>'mime_type'
   FROM pgmq.q_media_processing
   WHERE message->>'attachment_id' = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3'
   LIMIT 1),
  'video/mp4',
  'queue payload keeps the video mime type'
);

SELECT is(
  (SELECT message->>'original_file_name'
   FROM pgmq.q_media_processing
   WHERE message->>'attachment_id' = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3'
   LIMIT 1),
  'Tatil klibi.mp4',
  'queue payload keeps the original video file name'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_policies p
    WHERE p.schemaname = 'storage'
      AND p.tablename = 'objects'
      AND p.policyname = 'mindloom_storage_select'
      AND p.qual LIKE '%video-captures%'
  ),
  'storage select policy covers the video-captures bucket'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_policies p
    WHERE p.schemaname = 'storage'
      AND p.tablename = 'objects'
      AND p.policyname = 'mindloom_storage_insert'
      AND p.with_check LIKE '%video-captures%'
  ),
  'storage insert policy covers the video-captures bucket'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_policies p
    WHERE p.schemaname = 'storage'
      AND p.tablename = 'objects'
      AND p.policyname = 'mindloom_storage_update'
      AND p.qual LIKE '%video-captures%'
      AND p.with_check LIKE '%video-captures%'
  ),
  'storage update policy covers the video-captures bucket'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_policies p
    WHERE p.schemaname = 'storage'
      AND p.tablename = 'objects'
      AND p.policyname = 'mindloom_storage_delete'
      AND p.qual LIKE '%video-captures%'
  ),
  'storage delete policy covers the video-captures bucket'
);

SELECT * FROM finish();

ROLLBACK;

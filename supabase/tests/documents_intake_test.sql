-- ============================================================================
-- Test: supabase/tests/documents_intake_test.sql
-- Açıklama:
--   D1 belge alımı:
--   1. `documents` bucket'ı private, 25 MB limitli ve belge MIME'larına açık.
--   2. `attachments` bucket kontrolü `documents` kabul eder.
--   3. `timeline_entries` `document_capture` türünü kabul eder.
--   4. Ek yüklendiğinde kuyruk mesajı `original_file_name` taşır.
--   5. `ai_analyses` `document_extraction` türünü kabul eder.
--   6. Storage politikaları `documents` bucket'ını kapsar.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(9);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  '88888888-8888-4888-8888-888888888888',
  'documents-owner@mindloom.test',
  '{"full_name":"Documents Owner"}'::jsonb
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM storage.buckets b
    WHERE b.id = 'documents' AND b.public = false
  ),
  'documents bucket exists and is private'
);

SELECT is(
  (SELECT file_size_limit FROM storage.buckets WHERE id = 'documents'),
  26214400::bigint,
  'documents bucket enforces the 25 MB limit'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM storage.buckets b
    WHERE b.id = 'documents'
      AND b.allowed_mime_types @> ARRAY['application/pdf']::text[]
      AND b.allowed_mime_types @> ARRAY[
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ]::text[]
      AND b.allowed_mime_types @> ARRAY[
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ]::text[]
  ),
  'documents bucket allows PDF, DOCX and XLSX'
);

SET LOCAL ROLE authenticated;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '88888888-8888-4888-8888-888888888888', 'role', 'authenticated')::text,
  true
);

INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
  (SELECT id FROM public.workspaces WHERE owner_id = '88888888-8888-4888-8888-888888888888' LIMIT 1),
  '88888888-8888-4888-8888-888888888888',
  'quick_thought',
  'Belge fikri',
  'Sözleşme incelenecek.'
);

INSERT INTO public.timeline_entries (
  id, workspace_id, node_id, created_by, entry_type, body_md, client_mutation_id
)
SELECT
  'ffffffff-ffff-4fff-8fff-fffffffffff1',
  mn.workspace_id,
  mn.id,
  mn.created_by,
  'document_capture',
  '',
  'documents-intake-entry'
FROM public.mind_nodes mn
WHERE mn.id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1';

SELECT ok(
  EXISTS (
    SELECT 1
    FROM public.timeline_entries
    WHERE id = 'ffffffff-ffff-4fff-8fff-fffffffffff1'
      AND entry_type = 'document_capture'
  ),
  'timeline_entries accepts document_capture'
);

INSERT INTO public.attachments (
  id, workspace_id, node_id, timeline_entry_id, uploaded_by,
  bucket_id, storage_path, mime_type, original_file_name, file_size_bytes
)
SELECT
  'dddddddd-dddd-4ddd-8ddd-ddddddddddda',
  mn.workspace_id,
  mn.id,
  'ffffffff-ffff-4fff-8fff-fffffffffff1',
  mn.created_by,
  'documents',
  mn.workspace_id || '/' || mn.id || '/sozlesme.pdf',
  'application/pdf',
  '2026 Sozlesme.pdf',
  4096
FROM public.mind_nodes mn
WHERE mn.id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1';

RESET ROLE;

SELECT is(
  (SELECT count(*)::int
   FROM public.attachments
   WHERE id = 'dddddddd-dddd-4ddd-8ddd-ddddddddddda'
     AND bucket_id = 'documents'),
  1,
  'attachments accepts the documents bucket'
);

SELECT is(
  (SELECT message->>'original_file_name'
   FROM pgmq.q_media_processing
   WHERE message->>'attachment_id' = 'dddddddd-dddd-4ddd-8ddd-ddddddddddda'
   LIMIT 1),
  '2026 Sozlesme.pdf',
  'queue payload keeps the original file name'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ai_analyses_analysis_type_check'
      AND pg_get_constraintdef(oid) LIKE '%document_extraction%'
  ),
  'ai_analyses accepts document_extraction'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ai_analyses_analysis_type_check'
      AND pg_get_constraintdef(oid) LIKE '%document_ocr%'
  ),
  'ai_analyses accepts document_ocr'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_policies p
    WHERE p.schemaname = 'storage'
      AND p.tablename = 'objects'
      AND p.policyname = 'mindloom_storage_select'
      AND p.qual LIKE '%documents%'
  ),
  'storage select policy covers the documents bucket'
);

SELECT * FROM finish();

ROLLBACK;

-- ============================================================================
-- Test: supabase/tests/attachment_capture_rpc_test.sql
-- Description: PKG-09 transactional document/video attachment capture RPC.
-- Run: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(12);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  (
    '99999999-9999-4999-8999-999999999999',
    'capture-owner@mindloom.test',
    '{"full_name":"Capture Owner"}'::jsonb
  ),
  (
    '99999999-9999-4999-8999-999999999998',
    'capture-other@mindloom.test',
    '{"full_name":"Capture Other"}'::jsonb
  );

SELECT set_config(
  'test.rpc_ws',
  (SELECT id::text FROM public.workspaces WHERE owner_id = '99999999-9999-4999-8999-999999999999' LIMIT 1),
  true
);

SELECT ok(
  has_function_privilege(
    'authenticated',
    'public.create_attachment_capture(uuid,uuid,text,text,text,text,text,text,bigint)',
    'EXECUTE'
  ),
  'authenticated can call the attachment capture RPC'
);

SELECT ok(
  NOT has_function_privilege(
    'anon',
    'public.create_attachment_capture(uuid,uuid,text,text,text,text,text,text,bigint)',
    'EXECUTE'
  ),
  'anon cannot call the attachment capture RPC'
);

SELECT ok(
  NOT (
    SELECT prosecdef
    FROM pg_proc
    WHERE oid = 'public.create_attachment_capture(uuid,uuid,text,text,text,text,text,text,bigint)'::regprocedure
  ),
  'public attachment capture wrapper runs as security invoker'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '99999999-9999-4999-8999-999999999999', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md
) VALUES (
  '99999999-9999-4999-8999-999999999991',
  current_setting('test.rpc_ws')::uuid,
  '99999999-9999-4999-8999-999999999999',
  'quick_thought',
  'Capture RPC idea',
  'Attachment capture RPC test.'
);

SELECT set_config(
  'test.doc_payload',
  public.create_attachment_capture(
    current_setting('test.rpc_ws')::uuid,
    '99999999-9999-4999-8999-999999999991'::uuid,
    'rpc-doc-1',
    'document',
    'Document caption',
    current_setting('test.rpc_ws') || '/99999999-9999-4999-8999-999999999991/rpc-doc-1.pdf',
    'application/pdf',
    'rpc-doc.pdf',
    4096
  )::text,
  true
);

SELECT set_config(
  'test.video_payload',
  public.create_attachment_capture(
    current_setting('test.rpc_ws')::uuid,
    '99999999-9999-4999-8999-999999999991'::uuid,
    'rpc-video-1',
    'video',
    'Video caption',
    current_setting('test.rpc_ws') || '/99999999-9999-4999-8999-999999999991/rpc-video-1.mp4',
    'video/mp4',
    'rpc-video.mp4',
    8192
  )::text,
  true
);

RESET ROLE;

SELECT ok(
  current_setting('test.doc_payload')::jsonb ? 'timeline_entry_id'
  AND current_setting('test.doc_payload')::jsonb ? 'attachment_id',
  'document capture returns both created ids'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM public.timeline_entries
    WHERE node_id = '99999999-9999-4999-8999-999999999991'
      AND entry_type = 'document_capture'
      AND created_by = '99999999-9999-4999-8999-999999999999'
  ),
  1,
  'document capture creates one owned timeline entry'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM public.attachments
    WHERE node_id = '99999999-9999-4999-8999-999999999991'
      AND bucket_id = 'documents'
      AND uploaded_by = '99999999-9999-4999-8999-999999999999'
  ),
  1,
  'document capture creates one attachment'
);

SELECT ok(
  current_setting('test.video_payload')::jsonb ? 'timeline_entry_id'
  AND current_setting('test.video_payload')::jsonb ? 'attachment_id',
  'video capture returns both created ids'
);

SELECT is(
  (
    SELECT count(*)::int
    FROM public.attachments a
    JOIN public.timeline_entries t ON t.id = a.timeline_entry_id
    WHERE a.node_id = '99999999-9999-4999-8999-999999999991'
      AND a.bucket_id = 'video-captures'
      AND t.entry_type = 'video_capture'
      AND a.workspace_id = current_setting('test.rpc_ws')::uuid
  ),
  1,
  'video capture creates linked video attachment in the same workspace'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '99999999-9999-4999-8999-999999999998', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT throws_ok(
  $$
    SELECT public.create_attachment_capture(
      current_setting('test.rpc_ws')::uuid,
      '99999999-9999-4999-8999-999999999991'::uuid,
      'rpc-other-1',
      'document',
      '',
      current_setting('test.rpc_ws') || '/99999999-9999-4999-8999-999999999991/rpc-other-1.pdf',
      'application/pdf',
      'other.pdf',
      1024
    )
  $$,
  'P0001',
  'NODE_NOT_FOUND',
  'another user cannot attach files to a node they do not own'
);

RESET ROLE;

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '99999999-9999-4999-8999-999999999999', 'role', 'authenticated')::text,
  true
);

SET LOCAL ROLE authenticated;

SELECT throws_ok(
  $$
    SELECT public.create_attachment_capture(
      current_setting('test.rpc_ws')::uuid,
      '99999999-9999-4999-8999-999999999991'::uuid,
      'rpc-bad-kind',
      'audio',
      '',
      current_setting('test.rpc_ws') || '/99999999-9999-4999-8999-999999999991/audio.m4a',
      'audio/mp4',
      'audio.m4a',
      1024
    )
  $$,
  'P0001',
  'INVALID_CAPTURE_KIND',
  'unsupported capture kinds are rejected'
);

SELECT throws_ok(
  $$
    SELECT public.create_attachment_capture(
      current_setting('test.rpc_ws')::uuid,
      '99999999-9999-4999-8999-999999999991'::uuid,
      'rpc-bad-path',
      'document',
      '',
      'other-workspace/path/file.pdf',
      'application/pdf',
      'file.pdf',
      1024
    )
  $$,
  'P0001',
  'INVALID_CAPTURE_REQUEST',
  'storage paths outside the workspace/node prefix are rejected'
);

RESET ROLE;

SELECT is(
  (
    SELECT count(*)::int
    FROM public.timeline_entries
    WHERE node_id = '99999999-9999-4999-8999-999999999991'
  ),
  2,
  'rejected RPC calls do not leave partial timeline rows'
);

SELECT * FROM finish();

ROLLBACK;

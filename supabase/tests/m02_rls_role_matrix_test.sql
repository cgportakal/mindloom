-- ============================================================================
-- Test: supabase/tests/m02_rls_role_matrix_test.sql
-- Açıklama:
--   M02 güvenlik düzeltmelerinin pgTAP rol matrisi:
--   1. Aynı workspace içindeki viewer/editor, Vault alt varlıklarını göremez.
--   2. Storage capture path'leri parent-node, export path'leri kullanıcı bazlıdır.
--   3. Entitlement ve AI ledger alanları authenticated için yazılamaz.
--   4. node_versions / timeline_entries append-onlydır.
--   5. Harici kimlik doğrulama alanları istemciye kapalıdır.
-- Çalıştırma:
--   Supabase CLI kurulu ve yerel stack çalışır durumdayken:
--   `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(55);

-- Test kullanıcıları ve A'nın kişisel workspace'i.
INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'm02-owner@mindloom.test', '{"full_name":"M02 Owner"}'::jsonb),
  ('22222222-2222-4222-8222-222222222222', 'm02-viewer@mindloom.test', '{"full_name":"M02 Viewer"}'::jsonb),
  ('33333333-3333-4333-8333-333333333333', 'm02-editor@mindloom.test', '{"full_name":"M02 Editor"}'::jsonb);

SELECT ok(
  EXISTS (SELECT 1 FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111'),
  'auth trigger should create the owner workspace'
);

INSERT INTO public.workspace_members (workspace_id, user_id, role)
VALUES
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    '22222222-2222-4222-8222-222222222222',
    'viewer'
  ),
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    '33333333-3333-4333-8333-333333333333',
    'editor'
  );

-- Node ID'leri sabit tutulur; workspace_id, Owner A workspace'inden okunur.
INSERT INTO public.mind_nodes (
  id, workspace_id, created_by, node_type, title, current_content_md, is_vault
) VALUES
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    '11111111-1111-4111-8111-111111111111',
    'quick_thought', 'Public note', 'Public content', false
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    '11111111-1111-4111-8111-111111111111',
    'quick_thought', 'Second public note', 'Second public content', false
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    '11111111-1111-4111-8111-111111111111',
    'quick_thought', 'Vault note', 'Vault content', true
  );

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
  true
);
SET LOCAL ROLE authenticated;

SELECT results_eq(
  $$SELECT count(*)::int FROM public.mind_nodes WHERE id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'owner can read the public node'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.mind_nodes WHERE id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[1],
  'owner can read the vault node'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_branches WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'public node has its main branch'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_branches WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[1],
  'vault node has its main branch'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_versions WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' AND version_number = 1$$,
  ARRAY[1],
  'public node has v1'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_versions WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' AND version_number = 1$$,
  ARRAY[1],
  'vault node has v1'
);

-- Owner, hem public hem Vault child kayıtlarını oluşturur.
INSERT INTO public.timeline_entries (workspace_id, node_id, branch_id, created_by, entry_type, body_md)
VALUES
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (SELECT id FROM public.node_branches WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' AND name = 'main'),
    '11111111-1111-4111-8111-111111111111',
    'text_note', 'Public timeline'
  ),
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    (SELECT id FROM public.node_branches WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' AND name = 'main'),
    '11111111-1111-4111-8111-111111111111',
    'text_note', 'Vault timeline'
  );

INSERT INTO public.attachments (workspace_id, node_id, uploaded_by, bucket_id, storage_path, mime_type, file_size_bytes)
VALUES
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '11111111-1111-4111-8111-111111111111',
    'audio-notes',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/public.m4a',
    'audio/mp4',
    1024
  ),
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    '11111111-1111-4111-8111-111111111111',
    'audio-notes',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc/vault.m4a',
    'audio/mp4',
    1024
  );

INSERT INTO public.node_embeddings (node_id, workspace_id, content_hash, embedding)
VALUES
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'public-hash',
    ('[' || repeat('0,', 1535) || '0]')::vector
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'vault-hash',
    ('[' || repeat('0,', 1535) || '0]')::vector
  );

INSERT INTO public.node_links (workspace_id, source_node_id, target_node_id, link_type)
VALUES
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'manual_reference'
  ),
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'semantic_auto'
  );

INSERT INTO public.ai_sessions (workspace_id, node_id, branch_id, created_by, session_mode)
VALUES
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (SELECT id FROM public.node_branches WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' AND name = 'main'),
    '11111111-1111-4111-8111-111111111111',
    'socratic_5w1h'
  ),
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    (SELECT id FROM public.node_branches WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' AND name = 'main'),
    '11111111-1111-4111-8111-111111111111',
    'socratic_5w1h'
  );

INSERT INTO public.ai_analyses (workspace_id, node_id, branch_id, requested_by, analysis_type)
VALUES
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (SELECT id FROM public.node_branches WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' AND name = 'main'),
    '11111111-1111-4111-8111-111111111111',
    'tier1_enrichment'
  ),
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    (SELECT id FROM public.node_branches WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' AND name = 'main'),
    '11111111-1111-4111-8111-111111111111',
    'tier1_enrichment'
  );

INSERT INTO public.media_items (node_id, workspace_id, media_subtype)
VALUES
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'article'
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'article'
  );

INSERT INTO public.media_highlights (
  workspace_id, media_node_id, linked_idea_node_id, created_by, highlight_kind, quoted_text
) VALUES
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    '11111111-1111-4111-8111-111111111111',
    'text_quote', 'Public quote'
  ),
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '11111111-1111-4111-8111-111111111111',
    'text_quote', 'Vault quote'
  );

INSERT INTO public.attachment_highlights (
  workspace_id, attachment_id, linked_idea_node_id, created_by, timestamp_seconds, note_md
) VALUES
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    (SELECT id FROM public.attachments WHERE storage_path = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/public.m4a'),
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    '11111111-1111-4111-8111-111111111111',
    42, 'Public anchor'
  ),
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    (SELECT id FROM public.attachments WHERE storage_path = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc/vault.m4a'),
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '11111111-1111-4111-8111-111111111111',
    90, 'Vault anchor'
  );

INSERT INTO public.project_tasks (workspace_id, node_id, branch_id, title)
VALUES
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    (SELECT id FROM public.node_branches WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' AND name = 'main'),
    'Public task'
  ),
  (
    (SELECT id FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1),
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    (SELECT id FROM public.node_branches WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' AND name = 'main'),
    'Vault task'
  );

-- Storage test nesneleri.
INSERT INTO storage.objects (bucket_id, name)
VALUES
  (
    'audio-notes',
    (
      (SELECT id::text FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1)
      || '/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/public.m4a'
    )
  ),
  (
    'audio-notes',
    (
      (SELECT id::text FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1)
      || '/cccccccc-cccc-4ccc-8ccc-cccccccccccc/vault.m4a'
    )
  ),
  (
    'exports',
    (
      (SELECT id::text FROM public.workspaces WHERE owner_id = '11111111-1111-4111-8111-111111111111' LIMIT 1)
      || '/11111111-1111-4111-8111-111111111111/mindloom-backup.zip'
    )
  );

-- Viewer B: public kayıtları görür, Vault alt varlıklarını göremez.
RESET ROLE;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
  true
);
SET LOCAL ROLE authenticated;

SELECT results_eq(
  $$SELECT count(*)::int FROM public.mind_nodes WHERE id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public node'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.mind_nodes WHERE id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault node'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_branches WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public branch'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_branches WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault branch'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_versions WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public version'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_versions WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault version'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.timeline_entries WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public timeline entry'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.timeline_entries WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault timeline entry'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.attachments WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public attachment metadata'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.attachments WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault attachment metadata'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_embeddings WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public embedding row'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_embeddings WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault embedding row'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_links WHERE source_node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public node link'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.node_links WHERE source_node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault node link'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.ai_sessions WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public AI session'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.ai_sessions WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault AI session'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.ai_analyses WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public AI analysis'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.ai_analyses WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault AI analysis'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.media_items WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public media item'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.media_items WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault media item'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.media_highlights WHERE media_node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public media highlight'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.media_highlights WHERE media_node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault media highlight'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.attachment_highlights WHERE attachment_id IN (
      SELECT id FROM public.attachments WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    )$$,
  ARRAY[1],
  'viewer can read the public attachment highlight'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.attachment_highlights WHERE attachment_id IN (
      SELECT id FROM public.attachments WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
    )$$,
  ARRAY[0],
  'viewer cannot read the vault attachment highlight'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.project_tasks WHERE node_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  ARRAY[1],
  'viewer can read the public project task'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM public.project_tasks WHERE node_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  ARRAY[0],
  'viewer cannot read the vault project task'
);

-- Editor C: append-only ve server-only alanları değiştiremez.
RESET ROLE;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '33333333-3333-4333-8333-333333333333', 'role', 'authenticated')::text,
  true
);
SET LOCAL ROLE authenticated;

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.node_versions', 'UPDATE'),
  'authenticated cannot UPDATE node_versions'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.node_versions', 'DELETE'),
  'authenticated cannot DELETE node_versions'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.timeline_entries', 'UPDATE'),
  'authenticated cannot UPDATE timeline_entries'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.timeline_entries', 'DELETE'),
  'authenticated cannot DELETE timeline_entries'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.ai_analyses', 'UPDATE'),
  'authenticated cannot UPDATE ai_analyses'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.ai_analyses', 'DELETE'),
  'authenticated cannot DELETE ai_analyses'
);

-- Entitlement ve AI ledger kolon yetkileri.
SELECT ok(
  NOT has_column_privilege('authenticated', 'public.workspaces', 'plan_tier', 'UPDATE'),
  'authenticated cannot UPDATE workspaces.plan_tier'
);

SELECT ok(
  NOT has_column_privilege('authenticated', 'public.workspaces', 'monthly_ai_credit_limit_usd', 'UPDATE'),
  'authenticated cannot UPDATE workspaces.monthly_ai_credit_limit_usd'
);

SELECT ok(
  has_column_privilege('authenticated', 'public.workspaces', 'name', 'UPDATE'),
  'authenticated can UPDATE the safe workspace name column'
);

SELECT ok(
  NOT has_column_privilege('authenticated', 'public.ai_analyses', 'provider_model', 'UPDATE'),
  'authenticated cannot UPDATE ai_analyses.provider_model'
);

SELECT ok(
  NOT has_column_privilege('authenticated', 'public.ai_analyses', 'prompt_tokens', 'INSERT'),
  'authenticated cannot INSERT ai_analyses.prompt_tokens'
);

SELECT ok(
  has_column_privilege('authenticated', 'public.ai_analyses', 'analysis_type', 'INSERT'),
  'authenticated can INSERT the safe ai_analyses.analysis_type column'
);

-- Harici kimlik doğrulama sınırı.
SELECT ok(
  NOT has_column_privilege('authenticated', 'public.external_identities', 'is_verified', 'INSERT'),
  'authenticated cannot INSERT external_identities.is_verified'
);

SELECT ok(
  NOT has_column_privilege('authenticated', 'public.external_identities', 'is_verified', 'UPDATE'),
  'authenticated cannot UPDATE external_identities.is_verified'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.external_identity_link_challenges', 'INSERT'),
  'authenticated cannot INSERT link challenges'
);

SELECT ok(
  NOT has_column_privilege('authenticated', 'public.external_identity_link_challenges', 'challenge_code_hash', 'SELECT'),
  'authenticated cannot SELECT challenge_code_hash'
);

SELECT ok(
  has_column_privilege('authenticated', 'public.external_identity_link_challenges', 'id', 'SELECT'),
  'authenticated can SELECT safe link challenge metadata'
);

-- Storage erişim matrisi: önce Owner A, sonra Viewer B.
RESET ROLE;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '11111111-1111-4111-8111-111111111111', 'role', 'authenticated')::text,
  true
);
SET LOCAL ROLE authenticated;

SELECT results_eq(
  $$SELECT count(*)::int FROM storage.objects WHERE bucket_id = 'audio-notes' AND name LIKE '%/cccccccc-cccc-4ccc-8ccc-cccccccccccc/vault.m4a'$$,
  ARRAY[1],
  'vault owner can read the vault capture object'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM storage.objects WHERE bucket_id = 'exports' AND name LIKE '%/11111111-1111-4111-8111-111111111111/mindloom-backup.zip'$$,
  ARRAY[1],
  'export owner can read the export object'
);

RESET ROLE;
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '22222222-2222-4222-8222-222222222222', 'role', 'authenticated')::text,
  true
);
SET LOCAL ROLE authenticated;

SELECT results_eq(
  $$SELECT count(*)::int FROM storage.objects WHERE bucket_id = 'audio-notes' AND name LIKE '%/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/public.m4a'$$,
  ARRAY[1],
  'viewer can read the public capture object'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM storage.objects WHERE bucket_id = 'audio-notes' AND name LIKE '%/cccccccc-cccc-4ccc-8ccc-cccccccccccc/vault.m4a'$$,
  ARRAY[0],
  'viewer cannot read the vault capture object'
);

SELECT results_eq(
  $$SELECT count(*)::int FROM storage.objects WHERE bucket_id = 'exports' AND name LIKE '%/11111111-1111-4111-8111-111111111111/mindloom-backup.zip'$$,
  ARRAY[0],
  'viewer cannot read another user export object'
);

SELECT * FROM finish();
ROLLBACK;

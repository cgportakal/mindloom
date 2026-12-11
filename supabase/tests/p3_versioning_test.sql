-- ============================================================================
-- Test: supabase/tests/p3_versioning_test.sql
-- Açıklama:
--   P3 Git-DAG versiyonlama RPC'lerinin pgTAP matrisi:
--   1. Kaydetme yeni versiyon üretir, aynı içerik no-op'tur.
--   2. Rollback kopya versiyon üretir, eski kayıtlar silinmez.
--   3. Fork yeni dal açar, main dokunulmaz; geçiş canlı dokümanı eşitler.
--   4. Merge hedef dala versiyon yazar, kaynak dalı kapatır, tekrarı engeller.
--   5. Başka kullanıcı ve anonim erişim reddedilir.
-- Çalıştırma: `supabase test db`
-- ============================================================================

BEGIN;

SELECT plan(34);

-- Test kullanıcıları; auth trigger kişisel workspace'i oluşturur.
INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  ('44444444-4444-4444-8444-444444444444', 'p3-owner@mindloom.test', '{"full_name":"P3 Owner"}'::jsonb),
  ('55555555-5555-4555-8555-555555555555', 'p3-other@mindloom.test', '{"full_name":"P3 Other"}'::jsonb);

-- Sahip A'nın düğümü; tetikleyici main + v1 üretir.
INSERT INTO public.mind_nodes (id, workspace_id, created_by, node_type, title, current_content_md)
VALUES (
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  (SELECT id FROM public.workspaces WHERE owner_id = '44444444-4444-4444-8444-444444444444' LIMIT 1),
  '44444444-4444-4444-8444-444444444444',
  'quick_thought',
  'v1 başlık',
  'v1 içerik'
);

SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '44444444-4444-4444-8444-444444444444', 'role', 'authenticated')::text,
  true
);
SET LOCAL ROLE authenticated;

-- 1-3: Tetikleyicinin ürettiği başlangıç DAG'ı
SELECT ok(
  EXISTS (
    SELECT 1 FROM public.node_branches
    WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
      AND name = 'main'
      AND is_default
  ),
  'insert trigger creates the default main branch'
);

SELECT is(
  (
    SELECT version_number FROM public.node_versions
    WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
      AND branch_id = (
        SELECT id FROM public.node_branches
        WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND is_default
      )
    ORDER BY version_number
    LIMIT 1
  ),
  1,
  'insert trigger creates version v1'
);

SELECT ok(
  (
    SELECT b.head_version_id = v.id
    FROM public.node_branches b
    JOIN public.node_versions v ON v.branch_id = b.id AND v.version_number = 1
    WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND b.is_default
  ),
  'main branch head points to v1'
);

-- 4-8: Kaydetme yeni versiyon üretir
SELECT lives_ok(
  $$SELECT private.commit_node_version(
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      'v2 başlık',
      'v2 içerik',
      'Başlık ve içerik güncellendi'
    )$$,
  'owner can commit a new version'
);

SELECT is(
  (
    SELECT v.version_number FROM public.node_versions v
    JOIN public.node_branches b ON b.head_version_id = v.id
    WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND b.is_default
  ),
  2,
  'commit moves the main head to v2'
);

SELECT is(
  (SELECT title FROM public.mind_nodes WHERE id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  'v2 başlık',
  'commit mirrors the title onto the live document'
);

SELECT is(
  (SELECT current_content_md FROM public.mind_nodes WHERE id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  'v2 içerik',
  'commit mirrors the content onto the live document'
);

SELECT is(
  (
    SELECT count(*)::int FROM public.timeline_entries
    WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
      AND entry_type = 'version_snapshot'
  ),
  1,
  'commit writes a version_snapshot timeline entry'
);

-- 9-10: Aynı içerik no-op
SELECT is(
  private.commit_node_version(
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'v2 başlık',
    'v2 içerik'
  ),
  (
    SELECT v.id FROM public.node_versions v
    JOIN public.node_branches b ON b.head_version_id = v.id
    WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND b.is_default
  ),
  'committing identical content returns the current head'
);

SELECT is(
  (
    SELECT count(*)::int FROM public.node_versions
    WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  ),
  2,
  'identical content does not create a noisy version'
);

-- 11-15: Rollback kopya üretir
SELECT lives_ok(
  $$SELECT private.rollback_node_version((
      SELECT v.id FROM public.node_versions v
      JOIN public.node_branches b ON b.id = v.branch_id
      WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
        AND b.is_default
        AND v.version_number = 1
    ))$$,
  'owner can roll back to v1'
);

SELECT is(
  (
    SELECT v.version_number FROM public.node_versions v
    JOIN public.node_branches b ON b.head_version_id = v.id
    WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND b.is_default
  ),
  3,
  'rollback creates v3 as the new head'
);

SELECT is(
  (
    SELECT v.author_kind FROM public.node_versions v
    JOIN public.node_branches b ON b.head_version_id = v.id
    WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND b.is_default
  ),
  'rollback',
  'rollback version records author_kind=rollback'
);

SELECT is(
  (SELECT current_content_md FROM public.mind_nodes WHERE id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  'v1 içerik',
  'rollback restores the v1 content'
);

SELECT is(
  (
    SELECT count(*)::int FROM public.node_versions
    WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  ),
  3,
  'rollback keeps v1 and v2 (non-destructive)'
);

-- 16-21: Fork
SELECT lives_ok(
  $$SELECT private.fork_node_branch(
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      (
        SELECT v.id FROM public.node_versions v
        JOIN public.node_branches b ON b.id = v.branch_id
        WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
          AND b.is_default
          AND v.version_number = 1
      ),
      'b-plan',
      'B Planı: Paket Servis',
      'Sadece paket servis'
    )$$,
  'owner can fork a new branch'
);

SELECT is(
  (
    SELECT b.forked_from_version_id FROM public.node_branches b
    WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND b.name = 'b-plan'
  ),
  (
    SELECT v.id FROM public.node_versions v
    JOIN public.node_branches b ON b.id = v.branch_id
    WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
      AND b.is_default
      AND v.version_number = 1
  ),
  'fork records the source version'
);

SELECT is(
  (
    SELECT v.content_md_snapshot FROM public.node_versions v
    JOIN public.node_branches b ON b.id = v.branch_id
    WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
      AND b.name = 'b-plan'
      AND v.version_number = 1
  ),
  'v1 içerik',
  'fork starts the branch with a copy of the source snapshot'
);

SELECT is(
  (SELECT active_branch_id FROM public.mind_nodes WHERE id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  (
    SELECT id FROM public.node_branches
    WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND name = 'b-plan'
  ),
  'fork switches the active branch'
);

SELECT is(
  (
    SELECT v.version_number FROM public.node_versions v
    JOIN public.node_branches b ON b.head_version_id = v.id
    WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND b.is_default
  ),
  3,
  'fork leaves the main branch head untouched'
);

SELECT is(
  (
    SELECT count(*)::int FROM public.timeline_entries
    WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
      AND entry_type = 'branch_fork'
  ),
  1,
  'fork writes a branch_fork timeline entry'
);

-- 22-26: Dal geçişi ve dalda commit
SELECT lives_ok(
  $$SELECT private.switch_node_branch((
      SELECT id FROM public.node_branches
      WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND is_default
    ))$$,
  'owner can switch back to main'
);

SELECT is(
  (SELECT current_content_md FROM public.mind_nodes WHERE id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  'v1 içerik',
  'switching mirrors the main head content'
);

SELECT lives_ok(
  $$SELECT private.switch_node_branch((
      SELECT id FROM public.node_branches
      WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND name = 'b-plan'
    ))$$,
  'owner can switch to the forked branch'
);

SELECT lives_ok(
  $$SELECT private.commit_node_version(
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      'B planı v2',
      'B planı içeriği'
    )$$,
  'owner can commit on the forked branch'
);

SELECT lives_ok(
  $$SELECT private.switch_node_branch((
      SELECT id FROM public.node_branches
      WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND is_default
    ))$$,
  'owner can switch back to main before merging'
);

-- 27-30: Merge
SELECT lives_ok(
  $$SELECT private.complete_branch_merge(
      (
        SELECT id FROM public.node_branches
        WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND name = 'b-plan'
      ),
      'Birleşik başlık',
      'Birleşik içerik',
      'B planı main ile birleştirildi'
    )$$,
  'owner can merge the branch into main'
);

SELECT is(
  (
    SELECT v.version_number FROM public.node_versions v
    JOIN public.node_branches b ON b.head_version_id = v.id
    WHERE b.node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND b.is_default
  ),
  4,
  'merge creates v4 on the target branch'
);

SELECT is(
  (
    SELECT status FROM public.node_branches
    WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND name = 'b-plan'
  ),
  'merged',
  'merge marks the source branch as merged'
);

SELECT is(
  (
    SELECT count(*)::int FROM public.timeline_entries
    WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
      AND entry_type = 'branch_merge'
  ),
  1,
  'merge writes a branch_merge timeline entry'
);

-- 31: Aynı dal ikinci kez birleştirilemez
SELECT throws_ok(
  $$SELECT private.complete_branch_merge(
      (
        SELECT id FROM public.node_branches
        WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' AND name = 'b-plan'
      ),
      'Tekrar',
      'Tekrar'
    )$$,
  'P0001',
  'SOURCE_NOT_ACTIVE',
  'merging an already merged branch is rejected'
);

-- 32-33: Başka kullanıcı erişemez
SELECT set_config(
  'request.jwt.claims',
  json_build_object('sub', '55555555-5555-4555-8555-555555555555', 'role', 'authenticated')::text,
  true
);

SELECT throws_ok(
  $$SELECT private.commit_node_version(
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      'Saldırı',
      'Saldırı'
    )$$,
  'P0001',
  'NODE_NOT_FOUND',
  'another user cannot commit on the node'
);

SELECT is(
  (
    SELECT count(*)::int FROM public.node_versions
    WHERE node_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  ),
  0,
  'another user cannot read the node versions (RLS)'
);

-- 34: Anonim erişim
RESET ROLE;
SELECT set_config('request.jwt.claims', '', true);

SELECT throws_ok(
  $$SELECT private.commit_node_version(
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      'Anonim',
      'Anonim'
    )$$,
  'P0001',
  'UNAUTHENTICATED',
  'unauthenticated callers are rejected'
);

SELECT * FROM finish();

ROLLBACK;

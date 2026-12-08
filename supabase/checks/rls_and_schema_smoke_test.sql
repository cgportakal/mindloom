-- ============================================================================
-- Check: supabase/checks/rls_and_schema_smoke_test.sql
-- Açıklama:
--   1. Tüm public tablolarda RLS'nin aktif olduğunu doğrular.
--   2. İndekslenmemiş Foreign Key bulunmadığını doğrular.
--   3. İki farklı kullanıcı (User A ve User B) arasında çok kiracılı (Multi-Tenant)
--      veri izolasyonunun %100 çalıştığını doğrular.
--   4. Yeni bir `mind_node` eklendiğinde otomatik `main` dalı ve `v1` versiyonunun
--      oluştuğunu doğrular.
--   5. Bu dosya yalnızca temel şema ve çalışma alanı izolasyonunu kontrol eder.
--      Vault alt varlıkları, Storage, append-only ve harici kimlik senaryoları
--      `m02_rls_role_matrix_test.sql` içindeki pgTAP matrisiyle doğrulanır.
--      `match_related_nodes` için ayrı bir vektör/RLS testi uygulama kodu fazında eklenecektir.
-- Çalıştırma: `npx supabase test db supabase/checks/rls_and_schema_smoke_test.sql`
-- ============================================================================

begin;

select plan(1);

do $$
declare
  v_unprotected_tables int;
  v_unindexed_fks int;
  v_user_a uuid := '019396a0-0000-7000-8000-000000000001';
  v_user_b uuid := '019396a0-0000-7000-8000-000000000002';
  v_ws_a uuid;
  v_node_public uuid;
  v_node_private uuid;
  v_branch_count int;
  v_visible_to_b int;
begin
  -- 1. RLS Denetimi: `public` şemasında RLS kapalı hiçbir tablo olmamalı
  select count(*) into v_unprotected_tables
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
    and c.relrowsecurity = false;

  if v_unprotected_tables > 0 then
    raise exception 'GÜVENLİK HATASI: public şemasında RLS aktif olmayan % tablo var!', v_unprotected_tables;
  end if;

  -- 2. Foreign Key İndeks Denetimi
  select count(*) into v_unindexed_fks
  from pg_constraint c
  join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
  where c.contype = 'f'
    and c.connamespace = 'public'::regnamespace
    and not exists (
      select 1 from pg_index i
      where i.indrelid = c.conrelid and a.attnum = any(i.indkey)
    );

  if v_unindexed_fks > 0 then
    raise exception 'PERFORMANS HATASI: İndekslenmemiş % Foreign Key sütunu bulundu!', v_unindexed_fks;
  end if;

  -- 3. Test Kullanıcılarını Oluştur (Tetikleyici otomatik profil + çalışma alanı açmalıdır)
  insert into auth.users (id, email, raw_user_meta_data)
  values
    (v_user_a, 'ali@mindloom.test', '{"full_name": "Ali Mimar"}'::jsonb),
    (v_user_b, 'burak@mindloom.test', '{"full_name": "Burak Kullanici"}'::jsonb);

  select id into v_ws_a from public.workspaces where owner_id = v_user_a limit 1;
  if v_ws_a is null then
    raise exception 'HATA: Yeni kullanıcı için otomatik çalışma alanı oluşturulmadı!';
  end if;

  -- 4. User A Kimliğine Bürün ve Fikir Ekle
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into public.mind_nodes (workspace_id, created_by, node_type, title, current_content_md, allow_ai_processing)
  values (v_ws_a, v_user_a, 'business_idea', 'Yeldeğirmeni Taze Makarna Dükkanı', 'Al-götür konseptli butik makarna fikri', true)
  returning id into v_node_public;

  insert into public.mind_nodes (workspace_id, created_by, node_type, title, current_content_md, is_vault, allow_ai_processing)
  values (v_ws_a, v_user_a, 'quick_thought', 'Gizli Kasa Notu', 'Bu not asla YZ veya dış kullanıcıya sızmamalı', true, false)
  returning id into v_node_private;

  -- Otomatik Git-DAG (`main` dalı + `v1`) oluştuğunu doğrula
  select count(*) into v_branch_count
  from public.node_branches nb
  join public.node_versions nv on nv.id = nb.head_version_id
  where nb.node_id = v_node_public and nb.name = 'main' and nv.version_number = 1;

  if v_branch_count <> 1 then
    raise exception 'HATA: Yeni fikir için otomatik main dalı ve v1 versiyonu oluşmadı!';
  end if;

  -- 5. User B Kimliğine Geç -> User A'nın hiçbir notunu GÖREMEMELİDİR!
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select count(*) into v_visible_to_b
  from public.mind_nodes
  where workspace_id = v_ws_a;

  if v_visible_to_b <> 0 then
    raise exception 'KRİTİK RLS İHLALİ: User B, User A çalışma alanındaki % kaydı görebildi!', v_visible_to_b;
  end if;

  execute 'reset role';
end;
$$;

select ok(true, 'Schema smoke assertions passed: RLS, FK indexes, tenant isolation, and Git-DAG initialization');
select * from finish();
rollback;

-- ============================================================================
-- Migration: 20261205000300_nodes_branches_versions_timeline.sql
-- Açıklama : Çekirdek Zihin Düğümleri (`mind_nodes`), Polimorfik Kart Yapısı,
--            Evrim Aşamaları (`seed -> sprout -> project -> archived`),
--            Git-DAG Senaryo Dallanması (`node_branches`), Versiyon Zaman
--            Makinesi (`node_versions`) ve Kronolojik Gelişim Akışı (`timeline_entries`).
-- ============================================================================

-- 1. Çekirdek Zihin Düğümleri (Mind Nodes)
create table public.mind_nodes (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,

  -- Polimorfik Akıllı Kart Türü ve Evrim Yaşam Döngüsü
  node_type text not null default 'quick_thought'
    check (node_type in ('business_idea', 'app_idea', 'media_item', 'person_note', 'quick_thought')),
  stage text not null default 'seed'
    check (stage in ('seed', 'sprout', 'project', 'archived')),

  -- Yakalama Kaynağı (İzlenebilirlik ve Çevrimdışı İdempotency)
  capture_source text not null default 'mobile_quick'
    check (capture_source in ('mobile_quick', 'web_studio', 'share_sheet', 'widget', 'telegram_bot', 'whatsapp_bot', 'media_timestamp')),
  client_mutation_id text, -- Çevrimdışı kuyruk tekrarlarında çifte kaydı önler

  -- Canlı Ana Doküman (Güncel Sentezlenmiş Durum)
  title text not null default '',
  summary text,
  current_content_md text not null default '',
  tags text[] not null default '{}',
  metadata jsonb not null default '{}'::jsonb,

  -- Aktif Senaryo Dalı İşaretçisi (Döngüsel FK tablo oluşturulduktan sonra eklenir)
  active_branch_id uuid,

  -- Gizli Kasa (Vault) ve Yapay Zeka Mahremiyet Kontrolleri
  is_vault boolean not null default false,
  allow_ai_processing boolean not null default true,
  is_pinned boolean not null default false,

  -- Tam Metin Arama Vektörü (Otomatik Üretilen Sütun — Türkçe/İngilizce karma içerik için 'simple')
  search_vector tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(summary, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(current_content_md, '')), 'C')
  ) stored,

  last_touched_at timestamptz not null default now(),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Gizli Kasa notlarında kullanıcı açıkça açmadıkça YZ kapalı tutulabilir; şema düzeyinde esnek ama izlenebilir
  unique (workspace_id, client_mutation_id)
);

create trigger set_mind_nodes_updated_at
  before update on public.mind_nodes
  for each row execute function private.tg_set_updated_at();

-- 2. Senaryo Dalları (Idea Branches — Örn: "main / A Planı" vs "cloud-kitchen / B Planı")
create table public.node_branches (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  node_id uuid not null references public.mind_nodes(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,

  name text not null check (char_length(trim(name)) > 0), -- Örn: 'main', 'b-plani-paket-servis'
  display_title text not null, -- Örn: 'A Planı: Cadde Mağazası'
  hypothesis_note text, -- Bu dalın temel varsayımı nedir?
  is_default boolean not null default false,
  status text not null default 'active' check (status in ('active', 'merged', 'abandoned')),

  forked_from_version_id uuid, -- Hangi versiyondan dallandığı (FK aşağıda eklenir)
  head_version_id uuid,        -- Bu dalın en güncel versiyonu (FK aşağıda eklenir)

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (node_id, name)
);

create trigger set_node_branches_updated_at
  before update on public.node_branches
  for each row execute function private.tg_set_updated_at();

-- 3. Versiyon Zaman Makinesi (Node Versions — Değişmez Anlık Görüntüler / Git Commitleri)
create table public.node_versions (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  node_id uuid not null references public.mind_nodes(id) on delete cascade,
  branch_id uuid not null references public.node_branches(id) on delete cascade,
  parent_version_id uuid references public.node_versions(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,

  version_number integer not null check (version_number >= 1),
  author_kind text not null default 'user' check (author_kind in ('user', 'ai_synthesis', 'rollback')),
  title_snapshot text not null,
  content_md_snapshot text not null,
  metadata_snapshot jsonb not null default '{}'::jsonb,
  change_summary text, -- Örn: "Yeldeğirmeni saha gözlemi ve 900.000 TL bütçe sınırı eklendi"

  created_at timestamptz not null default now(),
  unique (branch_id, version_number)
);

-- Çapraz Yabancı Anahtar (FK) Bağlantılarının Tamamlanması
alter table public.mind_nodes
  add constraint mind_nodes_active_branch_id_fkey
  foreign key (active_branch_id) references public.node_branches(id) on delete set null;

alter table public.node_branches
  add constraint node_branches_forked_from_version_id_fkey
  foreign key (forked_from_version_id) references public.node_versions(id) on delete set null;

alter table public.node_branches
  add constraint node_branches_head_version_id_fkey
  foreign key (head_version_id) references public.node_versions(id) on delete set null;

-- 4. Kronolojik Gelişim Akışı (Timeline Entries — Her Yeni Ses, Görsel, Not, OCR Çıktısı)
create table public.timeline_entries (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  node_id uuid not null references public.mind_nodes(id) on delete cascade,
  branch_id uuid references public.node_branches(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,

  entry_type text not null
    check (entry_type in ('text_note', 'voice_memo', 'image_capture', 'web_clip', 'ai_insight', 'socratic_qa', 'stage_change')),
  body_md text not null default '',
  transcript_text text, -- Sesli notların STT çıktısı
  ocr_text text,        -- Görsellerin OCR/Vision çıktısı
  structured_payload jsonb not null default '{}'::jsonb, -- 5N1K soru-cevap çifti vb.
  synthesized_in_version_id uuid references public.node_versions(id) on delete set null, -- Hangi versiyona sentezlendi?

  created_at timestamptz not null default now()
);

-- 5. Multimedya Ekleri (Attachments — Ses, Fotoğraf, Çizim, PDF)
create table public.attachments (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  node_id uuid not null references public.mind_nodes(id) on delete cascade,
  timeline_entry_id uuid references public.timeline_entries(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete restrict,

  bucket_id text not null check (bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'exports')),
  storage_path text not null, -- Format: "{workspace_id}/{node_id}/{filename}"
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes >= 0),
  duration_seconds numeric(10, 2), -- Ses/video süresi
  width_px integer,
  height_px integer,

  created_at timestamptz not null default now(),
  unique (bucket_id, storage_path)
);

-- 6. Yeni Düğüm Oluştuğunda Otomatik `main` Dalı ve `v1` Başlangıç Versiyonu Üretici Tetikleyici
create or replace function private.initialize_mind_node_dag()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_branch_id uuid;
  v_version_id uuid;
begin
  v_branch_id := public.uuid_generate_v7();
  v_version_id := public.uuid_generate_v7();

  insert into public.node_branches (
    id, workspace_id, node_id, created_by, name, display_title, is_default
  ) values (
    v_branch_id, new.workspace_id, new.id, new.created_by, 'main', 'Ana Senaryo', true
  );

  insert into public.node_versions (
    id, workspace_id, node_id, branch_id, created_by,
    version_number, author_kind, title_snapshot, content_md_snapshot, metadata_snapshot, change_summary
  ) values (
    v_version_id, new.workspace_id, new.id, v_branch_id, new.created_by,
    1, 'user', new.title, new.current_content_md, new.metadata, 'İlk yakalama (v1)'
  );

  update public.node_branches
  set head_version_id = v_version_id
  where id = v_branch_id;

  update public.mind_nodes
  set active_branch_id = v_branch_id
  where id = new.id;

  return new;
end;
$$;

revoke execute on function private.initialize_mind_node_dag() from public, anon;
grant execute on function private.initialize_mind_node_dag() to authenticated, service_role;

create trigger after_mind_node_insert_init_dag
  after insert on public.mind_nodes
  for each row execute function private.initialize_mind_node_dag();

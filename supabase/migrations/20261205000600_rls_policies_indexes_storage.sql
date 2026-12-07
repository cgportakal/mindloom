-- ============================================================================
-- Migration: 20261205000600_rls_policies_indexes_storage.sql
-- Açıklama : Tüm Foreign Key / JSONB GIN / pgvector HNSW / Tam Metin İndeksleri,
--            Supabase Performans Standartlarına Uygun RLS Politikaları
--            (`TO authenticated` + `(select auth.uid())`) ve Storage Bucket Kuralları.
-- ============================================================================

-- ============================================================================
-- BÖLÜM A: EKSİKSİZ İNDEKS STRATEJİSİ (FK, RLS, JSONB, PGVECTOR, TAM METİN)
-- ============================================================================

-- Tenancy & Profiles
create index workspaces_owner_id_idx on public.workspaces (owner_id);
create index workspace_members_user_id_idx on public.workspace_members (user_id);
create index workspace_members_workspace_id_idx on public.workspace_members (workspace_id);
create index user_ai_credentials_workspace_id_idx on public.user_ai_credentials (workspace_id);
create index user_ai_credentials_created_by_idx on public.user_ai_credentials (created_by);
create index external_identities_workspace_id_idx on public.external_identities (workspace_id);
create index external_identities_user_id_idx on public.external_identities (user_id);

-- Mind Nodes, Branches, Versions, Timeline, Attachments
create index mind_nodes_workspace_stage_updated_idx
  on public.mind_nodes (workspace_id, stage, last_touched_at desc);
create index mind_nodes_workspace_type_idx
  on public.mind_nodes (workspace_id, node_type);
create index mind_nodes_created_by_idx on public.mind_nodes (created_by);
create index mind_nodes_active_branch_id_idx on public.mind_nodes (active_branch_id);
create index mind_nodes_metadata_gin_idx on public.mind_nodes using gin (metadata jsonb_path_ops);
create index mind_nodes_tags_gin_idx on public.mind_nodes using gin (tags);
create index mind_nodes_search_vector_gin_idx on public.mind_nodes using gin (search_vector);
create index mind_nodes_title_trgm_idx on public.mind_nodes using gin (title gin_trgm_ops);

create index node_branches_workspace_id_idx on public.node_branches (workspace_id);
create index node_branches_node_id_idx on public.node_branches (node_id);
create index node_branches_created_by_idx on public.node_branches (created_by);
create index node_branches_forked_from_version_id_idx on public.node_branches (forked_from_version_id);
create index node_branches_head_version_id_idx on public.node_branches (head_version_id);

create index node_versions_workspace_id_idx on public.node_versions (workspace_id);
create index node_versions_node_id_created_idx on public.node_versions (node_id, created_at desc);
create index node_versions_branch_id_idx on public.node_versions (branch_id);
create index node_versions_parent_version_id_idx on public.node_versions (parent_version_id);
create index node_versions_created_by_idx on public.node_versions (created_by);

create index timeline_entries_workspace_id_idx on public.timeline_entries (workspace_id);
create index timeline_entries_node_created_idx on public.timeline_entries (node_id, created_at desc);
create index timeline_entries_branch_id_idx on public.timeline_entries (branch_id);
create index timeline_entries_created_by_idx on public.timeline_entries (created_by);
create index timeline_entries_synthesized_version_idx on public.timeline_entries (synthesized_in_version_id);

create index attachments_workspace_id_idx on public.attachments (workspace_id);
create index attachments_node_id_idx on public.attachments (node_id);
create index attachments_timeline_entry_id_idx on public.attachments (timeline_entry_id);
create index attachments_uploaded_by_idx on public.attachments (uploaded_by);

-- Semantic Graph & AI Runs
create index node_embeddings_workspace_id_idx on public.node_embeddings (workspace_id);
create index node_embeddings_hnsw_cosine_idx
  on public.node_embeddings using hnsw (embedding vector_cosine_ops)
  with (m = 16, ef_construction = 64);

create index node_links_workspace_id_idx on public.node_links (workspace_id);
create index node_links_source_node_id_idx on public.node_links (source_node_id);
create index node_links_target_node_id_idx on public.node_links (target_node_id);

create index ai_sessions_workspace_id_idx on public.ai_sessions (workspace_id);
create index ai_sessions_node_id_idx on public.ai_sessions (node_id);
create index ai_sessions_branch_id_idx on public.ai_sessions (branch_id);
create index ai_sessions_created_by_idx on public.ai_sessions (created_by);

create index ai_analyses_workspace_id_idx on public.ai_analyses (workspace_id);
create index ai_analyses_node_id_idx on public.ai_analyses (node_id, created_at desc);
create index ai_analyses_branch_id_idx on public.ai_analyses (branch_id);
create index ai_analyses_requested_by_idx on public.ai_analyses (requested_by);

-- Media Hub, Projects, Reminders & Inbox Queue
create index media_items_workspace_status_duration_idx
  on public.media_items (workspace_id, consumption_status, estimated_duration_minutes);

create index media_highlights_workspace_id_idx on public.media_highlights (workspace_id);
create index media_highlights_media_node_id_idx on public.media_highlights (media_node_id);
create index media_highlights_linked_idea_node_id_idx on public.media_highlights (linked_idea_node_id);
create index media_highlights_created_by_idx on public.media_highlights (created_by);

create index project_tasks_workspace_id_idx on public.project_tasks (workspace_id);
create index project_tasks_node_status_idx on public.project_tasks (node_id, status, sort_order);
create index project_tasks_branch_id_idx on public.project_tasks (branch_id);
create index project_tasks_assigned_to_idx on public.project_tasks (assigned_to);

create index reminders_workspace_id_idx on public.reminders (workspace_id);
create index reminders_node_id_idx on public.reminders (node_id);
create index reminders_user_pending_due_idx
  on public.reminders (user_id, remind_at)
  where status in ('pending', 'snoozed');

create index capture_inbox_queue_workspace_id_idx on public.capture_inbox_queue (workspace_id);
create index capture_inbox_queue_user_id_idx on public.capture_inbox_queue (user_id);
create index capture_inbox_queue_resulting_node_id_idx on public.capture_inbox_queue (resulting_node_id);
create index capture_inbox_queue_pending_idx
  on public.capture_inbox_queue (created_at)
  where processing_status = 'pending';

-- ============================================================================
-- BÖLÜM B: TÜM PUBLIC TABLOLARDA ROW LEVEL SECURITY (RLS) AKTİFLEŞTİRME
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.user_ai_credentials enable row level security;
alter table public.external_identities enable row level security;
alter table public.mind_nodes enable row level security;
alter table public.node_branches enable row level security;
alter table public.node_versions enable row level security;
alter table public.timeline_entries enable row level security;
alter table public.attachments enable row level security;
alter table public.node_embeddings enable row level security;
alter table public.node_links enable row level security;
alter table public.ai_sessions enable row level security;
alter table public.ai_analyses enable row level security;
alter table public.media_items enable row level security;
alter table public.media_highlights enable row level security;
alter table public.project_tasks enable row level security;
alter table public.reminders enable row level security;
alter table public.capture_inbox_queue enable row level security;

-- Data API rol yetkileri (RLS satır bazında koruma sağlar)
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.v_free_time_candidates to authenticated;

-- ============================================================================
-- BÖLÜM C: YÜKSEK PERFORMANSLI RLS POLİTİKALARI (`TO authenticated` + InitPlan)
-- ============================================================================

-- 1. profiles (Sadece kendi profilini okur ve günceller)
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 2. workspaces
create policy "workspaces_select_member" on public.workspaces
  for select to authenticated
  using ((select private.is_workspace_member(id)) or owner_id = (select auth.uid()));

create policy "workspaces_insert_owner" on public.workspaces
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "workspaces_update_owner" on public.workspaces
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "workspaces_delete_owner" on public.workspaces
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- 3. workspace_members
create policy "workspace_members_select_member" on public.workspace_members
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy "workspace_members_insert_owner" on public.workspace_members
  for insert to authenticated
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner_id = (select auth.uid())
    )
  );

create policy "workspace_members_update_owner" on public.workspace_members
  for update to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner_id = (select auth.uid())
    )
  );

create policy "workspace_members_delete_owner_or_self" on public.workspace_members
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner_id = (select auth.uid())
    )
  );

-- 4. user_ai_credentials (BYOK referansları)
create policy "ai_credentials_select_member" on public.user_ai_credentials
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy "ai_credentials_insert_writer" on public.user_ai_credentials
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
  );

create policy "ai_credentials_update_writer" on public.user_ai_credentials
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));

create policy "ai_credentials_delete_writer" on public.user_ai_credentials
  for delete to authenticated
  using ((select private.has_workspace_write_access(workspace_id)));

-- 5. external_identities (Telegram / WhatsApp Bot Eşleşmeleri)
create policy "external_identities_select_own" on public.external_identities
  for select to authenticated
  using (user_id = (select auth.uid()) and (select private.is_workspace_member(workspace_id)));

create policy "external_identities_insert_own" on public.external_identities
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.has_workspace_write_access(workspace_id)));

create policy "external_identities_update_own" on public.external_identities
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select private.has_workspace_write_access(workspace_id)));

create policy "external_identities_delete_own" on public.external_identities
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- 6. mind_nodes (Gizli Kasa `is_vault = true` kayıtları yalnızca oluşturan sahibine görünür!)
create policy "mind_nodes_select_policy" on public.mind_nodes
  for select to authenticated
  using (
    (select private.is_workspace_member(workspace_id))
    and (is_vault = false or created_by = (select auth.uid()))
  );

create policy "mind_nodes_insert_policy" on public.mind_nodes
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
  );

create policy "mind_nodes_update_policy" on public.mind_nodes
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (is_vault = false or created_by = (select auth.uid()))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (is_vault = false or created_by = (select auth.uid()))
  );

create policy "mind_nodes_delete_policy" on public.mind_nodes
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (is_vault = false or created_by = (select auth.uid()))
  );

-- 7. Çalışma Alanı Tabanlı Alt Varlıklar İçin Tutarlı Politikalar
-- (node_branches, node_versions, timeline_entries, attachments, node_embeddings,
--  node_links, ai_sessions, ai_analyses, media_items, media_highlights, project_tasks)

-- node_branches
create policy "node_branches_select" on public.node_branches
  for select to authenticated using ((select private.is_workspace_member(workspace_id)));
create policy "node_branches_insert" on public.node_branches
  for insert to authenticated with check ((select private.has_workspace_write_access(workspace_id)));
create policy "node_branches_update" on public.node_branches
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));
create policy "node_branches_delete" on public.node_branches
  for delete to authenticated using ((select private.has_workspace_write_access(workspace_id)));

-- node_versions
create policy "node_versions_select" on public.node_versions
  for select to authenticated using ((select private.is_workspace_member(workspace_id)));
create policy "node_versions_insert" on public.node_versions
  for insert to authenticated with check ((select private.has_workspace_write_access(workspace_id)));
create policy "node_versions_update" on public.node_versions
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));
create policy "node_versions_delete" on public.node_versions
  for delete to authenticated using ((select private.has_workspace_write_access(workspace_id)));

-- timeline_entries
create policy "timeline_entries_select" on public.timeline_entries
  for select to authenticated using ((select private.is_workspace_member(workspace_id)));
create policy "timeline_entries_insert" on public.timeline_entries
  for insert to authenticated with check ((select private.has_workspace_write_access(workspace_id)));
create policy "timeline_entries_update" on public.timeline_entries
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));
create policy "timeline_entries_delete" on public.timeline_entries
  for delete to authenticated using ((select private.has_workspace_write_access(workspace_id)));

-- attachments
create policy "attachments_select" on public.attachments
  for select to authenticated using ((select private.is_workspace_member(workspace_id)));
create policy "attachments_insert" on public.attachments
  for insert to authenticated
  with check (uploaded_by = (select auth.uid()) and (select private.has_workspace_write_access(workspace_id)));
create policy "attachments_update" on public.attachments
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));
create policy "attachments_delete" on public.attachments
  for delete to authenticated using ((select private.has_workspace_write_access(workspace_id)));

-- node_embeddings
create policy "node_embeddings_select" on public.node_embeddings
  for select to authenticated using ((select private.is_workspace_member(workspace_id)));
create policy "node_embeddings_insert" on public.node_embeddings
  for insert to authenticated with check ((select private.has_workspace_write_access(workspace_id)));
create policy "node_embeddings_update" on public.node_embeddings
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));
create policy "node_embeddings_delete" on public.node_embeddings
  for delete to authenticated using ((select private.has_workspace_write_access(workspace_id)));

-- node_links
create policy "node_links_select" on public.node_links
  for select to authenticated using ((select private.is_workspace_member(workspace_id)));
create policy "node_links_insert" on public.node_links
  for insert to authenticated with check ((select private.has_workspace_write_access(workspace_id)));
create policy "node_links_update" on public.node_links
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));
create policy "node_links_delete" on public.node_links
  for delete to authenticated using ((select private.has_workspace_write_access(workspace_id)));

-- ai_sessions
create policy "ai_sessions_select" on public.ai_sessions
  for select to authenticated using ((select private.is_workspace_member(workspace_id)));
create policy "ai_sessions_insert" on public.ai_sessions
  for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.has_workspace_write_access(workspace_id)));
create policy "ai_sessions_update" on public.ai_sessions
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));
create policy "ai_sessions_delete" on public.ai_sessions
  for delete to authenticated using ((select private.has_workspace_write_access(workspace_id)));

-- ai_analyses
create policy "ai_analyses_select" on public.ai_analyses
  for select to authenticated using ((select private.is_workspace_member(workspace_id)));
create policy "ai_analyses_insert" on public.ai_analyses
  for insert to authenticated with check ((select private.has_workspace_write_access(workspace_id)));
create policy "ai_analyses_update" on public.ai_analyses
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));
create policy "ai_analyses_delete" on public.ai_analyses
  for delete to authenticated using ((select private.has_workspace_write_access(workspace_id)));

-- media_items
create policy "media_items_select" on public.media_items
  for select to authenticated using ((select private.is_workspace_member(workspace_id)));
create policy "media_items_insert" on public.media_items
  for insert to authenticated with check ((select private.has_workspace_write_access(workspace_id)));
create policy "media_items_update" on public.media_items
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));
create policy "media_items_delete" on public.media_items
  for delete to authenticated using ((select private.has_workspace_write_access(workspace_id)));

-- media_highlights
create policy "media_highlights_select" on public.media_highlights
  for select to authenticated using ((select private.is_workspace_member(workspace_id)));
create policy "media_highlights_insert" on public.media_highlights
  for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.has_workspace_write_access(workspace_id)));
create policy "media_highlights_update" on public.media_highlights
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));
create policy "media_highlights_delete" on public.media_highlights
  for delete to authenticated using ((select private.has_workspace_write_access(workspace_id)));

-- project_tasks
create policy "project_tasks_select" on public.project_tasks
  for select to authenticated using ((select private.is_workspace_member(workspace_id)));
create policy "project_tasks_insert" on public.project_tasks
  for insert to authenticated with check ((select private.has_workspace_write_access(workspace_id)));
create policy "project_tasks_update" on public.project_tasks
  for update to authenticated
  using ((select private.has_workspace_write_access(workspace_id)))
  with check ((select private.has_workspace_write_access(workspace_id)));
create policy "project_tasks_delete" on public.project_tasks
  for delete to authenticated using ((select private.has_workspace_write_access(workspace_id)));

-- 8. reminders & capture_inbox_queue (Kullanıcıya Özel Bildirim ve Kuyruklar)
create policy "reminders_select_own" on public.reminders
  for select to authenticated using (user_id = (select auth.uid()));
create policy "reminders_insert_own" on public.reminders
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_workspace_member(workspace_id)));
create policy "reminders_update_own" on public.reminders
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select private.is_workspace_member(workspace_id)));
create policy "reminders_delete_own" on public.reminders
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "capture_inbox_select_own" on public.capture_inbox_queue
  for select to authenticated using (user_id = (select auth.uid()));
create policy "capture_inbox_insert_own" on public.capture_inbox_queue
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.has_workspace_write_access(workspace_id)));
create policy "capture_inbox_update_own" on public.capture_inbox_queue
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select private.has_workspace_write_access(workspace_id)));
create policy "capture_inbox_delete_own" on public.capture_inbox_queue
  for delete to authenticated using (user_id = (select auth.uid()));

-- ============================================================================
-- BÖLÜM D: SUPABASE STORAGE BUCKET VE DOSYA ERİŞİM POLİTİKALARI
-- Not: Upsert desteği için SELECT + INSERT + UPDATE birlikte tanımlanmıştır.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('audio-notes', 'audio-notes', false, 52428800, array['audio/mp4', 'audio/m4a', 'audio/mpeg', 'audio/webm', 'audio/wav', 'audio/ogg']),
  ('visual-captures', 'visual-captures', false, 20971520, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf']),
  ('article-snapshots', 'article-snapshots', false, 20971520, array['text/markdown', 'text/html', 'audio/mpeg']),
  ('exports', 'exports', false, 524288000, array['application/zip', 'application/json'])
on conflict (id) do nothing;

create policy "mindloom_storage_select" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'exports')
    and (select private.is_workspace_member(((storage.foldername(name))[1])::uuid))
  );

create policy "mindloom_storage_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'exports')
    and (select private.has_workspace_write_access(((storage.foldername(name))[1])::uuid))
  );

create policy "mindloom_storage_update" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'exports')
    and (select private.has_workspace_write_access(((storage.foldername(name))[1])::uuid))
  )
  with check (
    bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'exports')
    and (select private.has_workspace_write_access(((storage.foldername(name))[1])::uuid))
  );

create policy "mindloom_storage_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'exports')
    and (select private.has_workspace_write_access(((storage.foldername(name))[1])::uuid))
  );

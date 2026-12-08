-- ============================================================================
-- Migration: 20261208000400_m02_cross_reference_integrity.sql
-- Açıklama : M02 Adım 4 — Child kayıtların workspace/node/branch/version
--            referanslarının aynı işaret ettiği kayıtla eşleşmesini zorunlu
--            kılan composite UNIQUE + FOREIGN KEY bütünlük ağı.
-- ============================================================================

-- 1. Composite referans hedefleri.
alter table public.mind_nodes
  add constraint mind_nodes_id_workspace_key unique (id, workspace_id);

alter table public.node_branches
  add constraint node_branches_id_node_workspace_key unique (id, node_id, workspace_id);

alter table public.node_versions
  add constraint node_versions_id_node_workspace_key unique (id, node_id, workspace_id);

alter table public.node_versions
  add constraint node_versions_id_node_workspace_branch_key unique (id, node_id, workspace_id, branch_id);

alter table public.timeline_entries
  add constraint timeline_entries_id_node_workspace_key unique (id, node_id, workspace_id);

alter table public.media_items
  add constraint media_items_node_workspace_key unique (node_id, workspace_id);

-- 2. Senaryo dalları.
alter table public.node_branches
  add constraint node_branches_node_workspace_fkey
  foreign key (node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

alter table public.node_branches
  add constraint node_branches_forked_version_node_workspace_fkey
  foreign key (forked_from_version_id, node_id, workspace_id)
  references public.node_versions (id, node_id, workspace_id)
  on delete set null;

alter table public.node_branches
  add constraint node_branches_head_version_branch_fkey
  foreign key (head_version_id, node_id, workspace_id, id)
  references public.node_versions (id, node_id, workspace_id, branch_id)
  on delete set null;

alter table public.mind_nodes
  add constraint mind_nodes_active_branch_node_workspace_fkey
  foreign key (active_branch_id, id, workspace_id)
  references public.node_branches (id, node_id, workspace_id)
  on delete set null;

-- 3. Versiyon zaman makinesi.
alter table public.node_versions
  add constraint node_versions_node_workspace_fkey
  foreign key (node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

alter table public.node_versions
  add constraint node_versions_branch_node_workspace_fkey
  foreign key (branch_id, node_id, workspace_id)
  references public.node_branches (id, node_id, workspace_id)
  on delete cascade;

alter table public.node_versions
  add constraint node_versions_parent_node_workspace_fkey
  foreign key (parent_version_id, node_id, workspace_id)
  references public.node_versions (id, node_id, workspace_id)
  on delete set null;

-- 4. Kronolojik gelişim akışı.
alter table public.timeline_entries
  add constraint timeline_entries_node_workspace_fkey
  foreign key (node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

alter table public.timeline_entries
  add constraint timeline_entries_branch_node_workspace_fkey
  foreign key (branch_id, node_id, workspace_id)
  references public.node_branches (id, node_id, workspace_id)
  on delete set null;

alter table public.timeline_entries
  add constraint timeline_entries_synthesized_version_node_workspace_fkey
  foreign key (synthesized_in_version_id, node_id, workspace_id)
  references public.node_versions (id, node_id, workspace_id)
  on delete set null;

-- 5. Ekler.
alter table public.attachments
  add constraint attachments_node_workspace_fkey
  foreign key (node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

alter table public.attachments
  add constraint attachments_timeline_node_workspace_fkey
  foreign key (timeline_entry_id, node_id, workspace_id)
  references public.timeline_entries (id, node_id, workspace_id)
  on delete cascade;

-- 6. Anlamsal hafıza ve zihin ağı.
alter table public.node_embeddings
  add constraint node_embeddings_node_workspace_fkey
  foreign key (node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

alter table public.node_links
  add constraint node_links_source_node_workspace_fkey
  foreign key (source_node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

alter table public.node_links
  add constraint node_links_target_node_workspace_fkey
  foreign key (target_node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

-- 7. AI oturumları ve analizleri.
alter table public.ai_sessions
  add constraint ai_sessions_node_workspace_fkey
  foreign key (node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

alter table public.ai_sessions
  add constraint ai_sessions_branch_node_workspace_fkey
  foreign key (branch_id, node_id, workspace_id)
  references public.node_branches (id, node_id, workspace_id)
  on delete set null;

alter table public.ai_analyses
  add constraint ai_analyses_node_workspace_fkey
  foreign key (node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

alter table public.ai_analyses
  add constraint ai_analyses_branch_node_workspace_fkey
  foreign key (branch_id, node_id, workspace_id)
  references public.node_branches (id, node_id, workspace_id)
  on delete set null;

-- 8. Medya kütüphanesi ve highlight'lar.
alter table public.media_items
  add constraint media_items_node_workspace_fkey
  foreign key (node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

alter table public.media_highlights
  add constraint media_highlights_media_node_workspace_fkey
  foreign key (media_node_id, workspace_id)
  references public.media_items (node_id, workspace_id)
  on delete cascade;

alter table public.media_highlights
  add constraint media_highlights_linked_idea_workspace_fkey
  foreign key (linked_idea_node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete set null;

-- 9. Aktif proje görevleri, hatırlatıcılar ve webhook kuyruğu.
alter table public.project_tasks
  add constraint project_tasks_node_workspace_fkey
  foreign key (node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

alter table public.project_tasks
  add constraint project_tasks_branch_node_workspace_fkey
  foreign key (branch_id, node_id, workspace_id)
  references public.node_branches (id, node_id, workspace_id)
  on delete set null;

alter table public.reminders
  add constraint reminders_node_workspace_fkey
  foreign key (node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete cascade;

alter table public.capture_inbox_queue
  add constraint capture_inbox_resulting_node_workspace_fkey
  foreign key (resulting_node_id, workspace_id)
  references public.mind_nodes (id, workspace_id)
  on delete set null;

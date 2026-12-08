-- ============================================================================
-- Migration: 20261208000100_m02_vault_child_rls.sql
-- Açıklama : M02 Adım 1 — Gizli Kasa (`is_vault = true`) kayıtlarının alt
--            varlıklardan (versiyon, timeline, attachment, AI, medya, görev)
--            sızmasını önleyen parent-node odaklı RLS politikaları.
--            Not: Bu migration append-only tarihçe ve Storage düzeltmelerini
--            içermez; onlar ayrı M02 adımlarında ele alınacaktır.
-- ============================================================================

-- 1. Vault ve workspace uyumlu parent-node erişim yardımcıları (`private` şeması)
create or replace function private.can_read_mind_node_in_workspace(
  p_node_id uuid,
  p_workspace_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.mind_nodes mn
    join public.workspace_members wm
      on wm.workspace_id = mn.workspace_id
     and wm.user_id = (select auth.uid())
    where mn.id = p_node_id
      and mn.workspace_id = p_workspace_id
      and (mn.is_vault = false or mn.created_by = (select auth.uid()))
  );
$$;

create or replace function private.can_write_mind_node_in_workspace(
  p_node_id uuid,
  p_workspace_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.mind_nodes mn
    join public.workspace_members wm
      on wm.workspace_id = mn.workspace_id
     and wm.user_id = (select auth.uid())
     and wm.role in ('owner', 'admin', 'editor')
    where mn.id = p_node_id
      and mn.workspace_id = p_workspace_id
      and (mn.is_vault = false or mn.created_by = (select auth.uid()))
  );
$$;

-- 2. Zihin Ağı bağlantıları: kaynak ve hedef düğümün ikisi de okunabilir olmalı.
create or replace function private.can_read_node_link_in_workspace(
  p_source_node_id uuid,
  p_target_node_id uuid,
  p_workspace_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and private.can_read_mind_node_in_workspace(p_source_node_id, p_workspace_id)
     and private.can_read_mind_node_in_workspace(p_target_node_id, p_workspace_id);
$$;

create or replace function private.can_write_node_link_in_workspace(
  p_source_node_id uuid,
  p_target_node_id uuid,
  p_workspace_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and private.can_write_mind_node_in_workspace(p_source_node_id, p_workspace_id)
     and private.can_write_mind_node_in_workspace(p_target_node_id, p_workspace_id);
$$;

-- 3. Medya vurguları: hem medya kaynağı hem bağlanan fikir düğümü korunmalı.
create or replace function private.can_read_media_highlight_in_workspace(
  p_media_node_id uuid,
  p_linked_idea_node_id uuid,
  p_workspace_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and private.can_read_mind_node_in_workspace(p_media_node_id, p_workspace_id)
     and (
       p_linked_idea_node_id is null
       or private.can_read_mind_node_in_workspace(p_linked_idea_node_id, p_workspace_id)
     );
$$;

create or replace function private.can_write_media_highlight_in_workspace(
  p_media_node_id uuid,
  p_linked_idea_node_id uuid,
  p_workspace_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and private.can_write_mind_node_in_workspace(p_media_node_id, p_workspace_id)
     and (
       p_linked_idea_node_id is null
       or private.can_write_mind_node_in_workspace(p_linked_idea_node_id, p_workspace_id)
     );
$$;

revoke execute on function private.can_read_mind_node_in_workspace(uuid, uuid) from public, anon;
revoke execute on function private.can_write_mind_node_in_workspace(uuid, uuid) from public, anon;
revoke execute on function private.can_read_node_link_in_workspace(uuid, uuid, uuid) from public, anon;
revoke execute on function private.can_write_node_link_in_workspace(uuid, uuid, uuid) from public, anon;
revoke execute on function private.can_read_media_highlight_in_workspace(uuid, uuid, uuid) from public, anon;
revoke execute on function private.can_write_media_highlight_in_workspace(uuid, uuid, uuid) from public, anon;

grant execute on function private.can_read_mind_node_in_workspace(uuid, uuid) to authenticated, service_role;
grant execute on function private.can_write_mind_node_in_workspace(uuid, uuid) to authenticated, service_role;
grant execute on function private.can_read_node_link_in_workspace(uuid, uuid, uuid) to authenticated, service_role;
grant execute on function private.can_write_node_link_in_workspace(uuid, uuid, uuid) to authenticated, service_role;
grant execute on function private.can_read_media_highlight_in_workspace(uuid, uuid, uuid) to authenticated, service_role;
grant execute on function private.can_write_media_highlight_in_workspace(uuid, uuid, uuid) to authenticated, service_role;

-- 4. Senaryo dalları: yalnızca parent düğümü okunabilir/yazılabilir olan üyeler.
drop policy if exists "node_branches_select" on public.node_branches;
drop policy if exists "node_branches_insert" on public.node_branches;
drop policy if exists "node_branches_update" on public.node_branches;
drop policy if exists "node_branches_delete" on public.node_branches;

create policy "node_branches_select" on public.node_branches
  for select to authenticated
  using ((select private.can_read_mind_node_in_workspace(node_id, workspace_id)));

create policy "node_branches_insert" on public.node_branches
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "node_branches_update" on public.node_branches
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "node_branches_delete" on public.node_branches
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

-- 5. Versiyon anlık görüntüleri: Vault snapshot'ları yalnızca sahibine görünür.
drop policy if exists "node_versions_select" on public.node_versions;
drop policy if exists "node_versions_insert" on public.node_versions;
drop policy if exists "node_versions_update" on public.node_versions;
drop policy if exists "node_versions_delete" on public.node_versions;

create policy "node_versions_select" on public.node_versions
  for select to authenticated
  using ((select private.can_read_mind_node_in_workspace(node_id, workspace_id)));

create policy "node_versions_insert" on public.node_versions
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "node_versions_update" on public.node_versions
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "node_versions_delete" on public.node_versions
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

-- 6. Kronolojik gelişim akışı: Vault transcript/OCR/notları yalnızca sahibine görünür.
drop policy if exists "timeline_entries_select" on public.timeline_entries;
drop policy if exists "timeline_entries_insert" on public.timeline_entries;
drop policy if exists "timeline_entries_update" on public.timeline_entries;
drop policy if exists "timeline_entries_delete" on public.timeline_entries;

create policy "timeline_entries_select" on public.timeline_entries
  for select to authenticated
  using ((select private.can_read_mind_node_in_workspace(node_id, workspace_id)));

create policy "timeline_entries_insert" on public.timeline_entries
  for insert to authenticated
  with check (
    (created_by is null or created_by = (select auth.uid()))
    and (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "timeline_entries_update" on public.timeline_entries
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "timeline_entries_delete" on public.timeline_entries
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

-- 7. Multimedya ekleri: Vault ses/görsel metadata'sı yalnızca sahibine görünür.
drop policy if exists "attachments_select" on public.attachments;
drop policy if exists "attachments_insert" on public.attachments;
drop policy if exists "attachments_update" on public.attachments;
drop policy if exists "attachments_delete" on public.attachments;

create policy "attachments_select" on public.attachments
  for select to authenticated
  using ((select private.can_read_mind_node_in_workspace(node_id, workspace_id)));

create policy "attachments_insert" on public.attachments
  for insert to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "attachments_update" on public.attachments
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "attachments_delete" on public.attachments
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

-- 8. Embedding'ler de hassas türetilmiş veridir; Vault'a ait vektörler gizlenir.
drop policy if exists "node_embeddings_select" on public.node_embeddings;
drop policy if exists "node_embeddings_insert" on public.node_embeddings;
drop policy if exists "node_embeddings_update" on public.node_embeddings;
drop policy if exists "node_embeddings_delete" on public.node_embeddings;

create policy "node_embeddings_select" on public.node_embeddings
  for select to authenticated
  using ((select private.can_read_mind_node_in_workspace(node_id, workspace_id)));

create policy "node_embeddings_insert" on public.node_embeddings
  for insert to authenticated
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "node_embeddings_update" on public.node_embeddings
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "node_embeddings_delete" on public.node_embeddings
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

-- 9. Zihin Ağı kenarları: kaynak ve hedef düğümün ikisi de erişilebilir olmalı.
drop policy if exists "node_links_select" on public.node_links;
drop policy if exists "node_links_insert" on public.node_links;
drop policy if exists "node_links_update" on public.node_links;
drop policy if exists "node_links_delete" on public.node_links;

create policy "node_links_select" on public.node_links
  for select to authenticated
  using ((select private.can_read_node_link_in_workspace(source_node_id, target_node_id, workspace_id)));

create policy "node_links_insert" on public.node_links
  for insert to authenticated
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_node_link_in_workspace(source_node_id, target_node_id, workspace_id))
  );

create policy "node_links_update" on public.node_links
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_node_link_in_workspace(source_node_id, target_node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_node_link_in_workspace(source_node_id, target_node_id, workspace_id))
  );

create policy "node_links_delete" on public.node_links
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_node_link_in_workspace(source_node_id, target_node_id, workspace_id))
  );

-- 10. Sokratik oturumlar: Vault fikirlerinin AI sohbetleri gizli kalır.
drop policy if exists "ai_sessions_select" on public.ai_sessions;
drop policy if exists "ai_sessions_insert" on public.ai_sessions;
drop policy if exists "ai_sessions_update" on public.ai_sessions;
drop policy if exists "ai_sessions_delete" on public.ai_sessions;

create policy "ai_sessions_select" on public.ai_sessions
  for select to authenticated
  using ((select private.can_read_mind_node_in_workspace(node_id, workspace_id)));

create policy "ai_sessions_insert" on public.ai_sessions
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "ai_sessions_update" on public.ai_sessions
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "ai_sessions_delete" on public.ai_sessions
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

-- 11. Derin AI analizleri: Vault raporları ve prompt çıktıları gizli kalır.
drop policy if exists "ai_analyses_select" on public.ai_analyses;
drop policy if exists "ai_analyses_insert" on public.ai_analyses;
drop policy if exists "ai_analyses_update" on public.ai_analyses;
drop policy if exists "ai_analyses_delete" on public.ai_analyses;

create policy "ai_analyses_select" on public.ai_analyses
  for select to authenticated
  using ((select private.can_read_mind_node_in_workspace(node_id, workspace_id)));

create policy "ai_analyses_insert" on public.ai_analyses
  for insert to authenticated
  with check (
    (requested_by is null or requested_by = (select auth.uid()))
    and (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "ai_analyses_update" on public.ai_analyses
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "ai_analyses_delete" on public.ai_analyses
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

-- 12. Medya kayıtları: Vault makale/film/podcast metadata'sı gizli kalır.
drop policy if exists "media_items_select" on public.media_items;
drop policy if exists "media_items_insert" on public.media_items;
drop policy if exists "media_items_update" on public.media_items;
drop policy if exists "media_items_delete" on public.media_items;

create policy "media_items_select" on public.media_items
  for select to authenticated
  using ((select private.can_read_mind_node_in_workspace(node_id, workspace_id)));

create policy "media_items_insert" on public.media_items
  for insert to authenticated
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "media_items_update" on public.media_items
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "media_items_delete" on public.media_items
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

-- 13. Highlight'lar ve zaman damgalı fikir çapaları.
drop policy if exists "media_highlights_select" on public.media_highlights;
drop policy if exists "media_highlights_insert" on public.media_highlights;
drop policy if exists "media_highlights_update" on public.media_highlights;
drop policy if exists "media_highlights_delete" on public.media_highlights;

create policy "media_highlights_select" on public.media_highlights
  for select to authenticated
  using ((select private.can_read_media_highlight_in_workspace(media_node_id, linked_idea_node_id, workspace_id)));

create policy "media_highlights_insert" on public.media_highlights
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_media_highlight_in_workspace(media_node_id, linked_idea_node_id, workspace_id))
  );

create policy "media_highlights_update" on public.media_highlights
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_media_highlight_in_workspace(media_node_id, linked_idea_node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_media_highlight_in_workspace(media_node_id, linked_idea_node_id, workspace_id))
  );

create policy "media_highlights_delete" on public.media_highlights
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_media_highlight_in_workspace(media_node_id, linked_idea_node_id, workspace_id))
  );

-- 14. Aktif proje görevleri: Vault fikirlerinden üretilen görevler gizli kalır.
drop policy if exists "project_tasks_select" on public.project_tasks;
drop policy if exists "project_tasks_insert" on public.project_tasks;
drop policy if exists "project_tasks_update" on public.project_tasks;
drop policy if exists "project_tasks_delete" on public.project_tasks;

create policy "project_tasks_select" on public.project_tasks
  for select to authenticated
  using ((select private.can_read_mind_node_in_workspace(node_id, workspace_id)));

create policy "project_tasks_insert" on public.project_tasks
  for insert to authenticated
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "project_tasks_update" on public.project_tasks
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

create policy "project_tasks_delete" on public.project_tasks
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

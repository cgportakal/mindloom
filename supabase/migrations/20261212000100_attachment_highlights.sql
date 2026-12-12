-- ============================================================================
-- Migration: 20261212000100_attachment_highlights.sql
-- Açıklama : FR-MED-05 — Ses/görsel eklerindeki belirli bir saniyeye fikir
--            bağlamayı sağlayan `attachment_highlights` tablosu. Her çapa,
--            bir dosya-zaman damgası ile bir fikir düğümü arasında çift yönlü
--            bağ kurar; Vault ve workspace izolasyonu parent-node odaklı RLS
--            yardımcılarıyla korunur.
-- ============================================================================

-- 1. Zaman damgalı fikir çapaları
create table public.attachment_highlights (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  attachment_id uuid not null references public.attachments(id) on delete cascade,
  linked_idea_node_id uuid references public.mind_nodes(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete cascade,

  timestamp_seconds integer not null check (timestamp_seconds >= 0),
  note_md text not null default '' check (char_length(note_md) <= 20000),

  created_at timestamptz not null default now()
);

-- 2. Yabancı anahtarlar ve sorgu yolları için indeksler
create index attachment_highlights_workspace_id_idx on public.attachment_highlights (workspace_id);
create index attachment_highlights_attachment_id_idx on public.attachment_highlights (attachment_id);
create index attachment_highlights_linked_idea_node_id_idx on public.attachment_highlights (linked_idea_node_id);
create index attachment_highlights_created_by_idx on public.attachment_highlights (created_by);

-- 3. Ebeveyn ek ve fikir düğümüne Vault-güvenli erişim yardımcıları
create or replace function private.can_read_attachment_in_workspace(
  p_attachment_id uuid,
  p_workspace_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and exists (
    select 1
    from public.attachments a
    where a.id = p_attachment_id
      and a.workspace_id = p_workspace_id
      and private.can_read_mind_node_in_workspace(a.node_id, a.workspace_id)
  );
$$;

create or replace function private.can_write_attachment_in_workspace(
  p_attachment_id uuid,
  p_workspace_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and exists (
    select 1
    from public.attachments a
    where a.id = p_attachment_id
      and a.workspace_id = p_workspace_id
      and private.can_write_mind_node_in_workspace(a.node_id, a.workspace_id)
  );
$$;

create or replace function private.can_read_attachment_highlight_in_workspace(
  p_attachment_id uuid,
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
     and private.can_read_attachment_in_workspace(p_attachment_id, p_workspace_id)
     and (
       p_linked_idea_node_id is null
       or private.can_read_mind_node_in_workspace(p_linked_idea_node_id, p_workspace_id)
     );
$$;

create or replace function private.can_write_attachment_highlight_in_workspace(
  p_attachment_id uuid,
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
     and private.can_write_attachment_in_workspace(p_attachment_id, p_workspace_id)
     and (
       p_linked_idea_node_id is null
       or private.can_write_mind_node_in_workspace(p_linked_idea_node_id, p_workspace_id)
     );
$$;

revoke execute on function private.can_read_attachment_in_workspace(uuid, uuid) from public, anon;
revoke execute on function private.can_write_attachment_in_workspace(uuid, uuid) from public, anon;
revoke execute on function private.can_read_attachment_highlight_in_workspace(uuid, uuid, uuid) from public, anon;
revoke execute on function private.can_write_attachment_highlight_in_workspace(uuid, uuid, uuid) from public, anon;

grant execute on function private.can_read_attachment_in_workspace(uuid, uuid) to authenticated, service_role;
grant execute on function private.can_write_attachment_in_workspace(uuid, uuid) to authenticated, service_role;
grant execute on function private.can_read_attachment_highlight_in_workspace(uuid, uuid, uuid) to authenticated, service_role;
grant execute on function private.can_write_attachment_highlight_in_workspace(uuid, uuid, uuid) to authenticated, service_role;

-- 4. RLS
alter table public.attachment_highlights enable row level security;

create policy "attachment_highlights_select" on public.attachment_highlights
  for select to authenticated
  using (
    (select private.can_read_attachment_highlight_in_workspace(attachment_id, linked_idea_node_id, workspace_id))
  );

create policy "attachment_highlights_insert" on public.attachment_highlights
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_attachment_highlight_in_workspace(attachment_id, linked_idea_node_id, workspace_id))
  );

create policy "attachment_highlights_update" on public.attachment_highlights
  for update to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_attachment_highlight_in_workspace(attachment_id, linked_idea_node_id, workspace_id))
  )
  with check (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_attachment_highlight_in_workspace(attachment_id, linked_idea_node_id, workspace_id))
  );

create policy "attachment_highlights_delete" on public.attachment_highlights
  for delete to authenticated
  using (
    (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_attachment_highlight_in_workspace(attachment_id, linked_idea_node_id, workspace_id))
  );

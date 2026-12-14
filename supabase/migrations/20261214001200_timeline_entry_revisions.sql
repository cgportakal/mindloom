-- ============================================================================
-- Migration: 20261214001200_timeline_entry_revisions.sql
-- Açıklama : FAZ 2 — Append-only timeline kayıtlarının transkript/OCR/belge
--            metni düzeltmeleri. Orijinal kayıt değiştirilmez; her düzeltme
--            yeni bir revizyon satırıdır. Revizyon eklendiğinde düğümün AI ve
--            embedding işleri yeniden kuyruğa alınır.
-- ============================================================================

create table public.timeline_entry_revisions (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  node_id uuid not null references public.mind_nodes(id) on delete cascade,
  timeline_entry_id uuid not null references public.timeline_entries(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  corrected_text text not null check (char_length(btrim(corrected_text)) > 0),
  created_at timestamptz not null default now()
);

create index timeline_entry_revisions_workspace_id_idx
  on public.timeline_entry_revisions (workspace_id);

create index timeline_entry_revisions_node_id_idx
  on public.timeline_entry_revisions (node_id);

create index timeline_entry_revisions_timeline_entry_id_idx
  on public.timeline_entry_revisions (timeline_entry_id);

create index timeline_entry_revisions_created_by_idx
  on public.timeline_entry_revisions (created_by);

create index timeline_entry_revisions_entry_created_idx
  on public.timeline_entry_revisions (timeline_entry_id, created_at desc);

alter table public.timeline_entry_revisions enable row level security;

create policy "timeline_entry_revisions_select" on public.timeline_entry_revisions
  for select to authenticated
  using ((select private.can_read_mind_node_in_workspace(node_id, workspace_id)));

create policy "timeline_entry_revisions_insert" on public.timeline_entry_revisions
  for insert to authenticated
  with check (
    (created_by is null or created_by = (select auth.uid()))
    and (select private.has_workspace_write_access(workspace_id))
    and (select private.can_write_mind_node_in_workspace(node_id, workspace_id))
  );

revoke all on public.timeline_entry_revisions from public, anon;
revoke update, delete on public.timeline_entry_revisions from authenticated;
grant select, insert on public.timeline_entry_revisions to authenticated;
grant all on public.timeline_entry_revisions to service_role;

-- Revizyon eklendiğinde AI zenginleştirme + embedding yeniden kuyruğa girer.
create or replace function private.enqueue_node_processing_on_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;

  perform public.enqueue_node_processing(new.node_id);
  return new;
end;
$$;

revoke execute on function private.enqueue_node_processing_on_revision() from public, anon, authenticated;

create trigger after_timeline_revision_enqueue_processing
  after insert on public.timeline_entry_revisions
  for each row execute function private.enqueue_node_processing_on_revision();

-- ============================================================================
-- Migration: 20261214000300_weekly_serendipity.sql
-- Açıklama : FR-REM-02 Haftalık Zihin Özeti (Serendipity). Sistem haftada bir
--            unutulmuş "Tohum" fikirleri sunar; kullanıcı hızlı karar verir
--            (şimdi geliştir / sonraya ertele / arşivle). Kararlar haftalık
--            tekrarı önlemek için bu tabloda tutulur.
-- ============================================================================

create table public.serendipity_offers (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  node_id uuid not null references public.mind_nodes(id) on delete cascade,

  week_start date not null,
  status text not null default 'pending'
    check (status in ('pending', 'promoted', 'snoozed', 'archived')),
  snooze_until timestamptz,
  decided_at timestamptz,

  created_at timestamptz not null default now(),

  unique (user_id, node_id, week_start)
);

create index serendipity_offers_workspace_id_idx on public.serendipity_offers (workspace_id);
create index serendipity_offers_user_id_idx on public.serendipity_offers (user_id);
create index serendipity_offers_node_id_idx on public.serendipity_offers (node_id);
create index serendipity_offers_week_start_idx on public.serendipity_offers (user_id, week_start);

alter table public.serendipity_offers enable row level security;

-- Kullanıcı yalnızca kendi tekliflerini görür ve yönetir.
create policy "serendipity_offers_select" on public.serendipity_offers
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "serendipity_offers_insert" on public.serendipity_offers
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_workspace_member(workspace_id))
  );

create policy "serendipity_offers_update" on public.serendipity_offers
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (select private.is_workspace_member(workspace_id))
  );

create policy "serendipity_offers_delete" on public.serendipity_offers
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ============================================================================
-- Migration: 20261205000400_semantic_graph_and_ai_runs.sql
-- Açıklama : `pgvector` Anlamsal Zihin Ağı (`node_embeddings`), Düğümler Arası
--            Otomatik/Manuel Bağlantılar (`node_links`), YZ Koç Oturumları,
--            Derin Araştırma Çıktıları (`ai_analyses`) ve Hibrit Arama RPC'si.
-- ============================================================================

-- 1. Vektör Gömmeleri (Anlamsal Hafıza — 1536 Boyutlu Çok Dilli Embedding)
create table public.node_embeddings (
  node_id uuid primary key references public.mind_nodes(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  embedding_model text not null default 'text-embedding-3-small',
  content_hash text not null, -- İçerik değişmediyse gereksiz yeniden embedding maliyetini önler
  embedding vector(1536) not null,
  updated_at timestamptz not null default now()
);

-- 2. Zihin Ağı Bağlantıları (Knowledge Graph Edges)
create table public.node_links (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  source_node_id uuid not null references public.mind_nodes(id) on delete cascade,
  target_node_id uuid not null references public.mind_nodes(id) on delete cascade,
  link_type text not null default 'semantic_auto'
    check (link_type in ('semantic_auto', 'manual_reference', 'inspired_by_media', 'person_related', 'derived_project')),
  similarity_score real check (similarity_score is null or (similarity_score >= 0 and similarity_score <= 1)),
  context_note text, -- Örn: "Podcast 18:42 saniyesindeki abonelik fikrinden doğdu"
  created_at timestamptz not null default now(),
  check (source_node_id <> target_node_id),
  unique (source_node_id, target_node_id, link_type)
);

-- 3. Sokratik 5N1K Fikir Koçu Oturumları (İnteraktif Soru-Cevap Durumu)
create table public.ai_sessions (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  node_id uuid not null references public.mind_nodes(id) on delete cascade,
  branch_id uuid references public.node_branches(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete cascade,

  session_mode text not null default 'socratic_5w1h'
    check (session_mode in ('socratic_5w1h', 'brainstorm_free', 'devil_advocate_chat')),
  messages jsonb not null default '[]'::jsonb,
  unanswered_questions jsonb not null default '[]'::jsonb,
  completeness_score smallint not null default 0 check (completeness_score between 0 and 100),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_ai_sessions_updated_at
  before update on public.ai_sessions
  for each row execute function private.tg_set_updated_at();

-- 4. Yapay Zeka Derin Analiz ve Araştırma Raporları + Maliyet İzleme
create table public.ai_analyses (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  node_id uuid not null references public.mind_nodes(id) on delete cascade,
  branch_id uuid references public.node_branches(id) on delete set null,
  requested_by uuid references auth.users(id) on delete set null,

  analysis_type text not null
    check (analysis_type in (
      'tier1_enrichment',
      'location_market_research',
      'advisory_board_swot',
      'lean_canvas',
      'action_plan_mvp',
      'weekly_serendipity'
    )),
  status text not null default 'queued'
    check (status in ('queued', 'running', 'completed', 'failed')),

  -- Şeffaflık ve Maliyet Muhasebesi
  provider_model text not null,
  billing_source text not null default 'platform_credit'
    check (billing_source in ('platform_credit', 'user_byok')),
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  estimated_cost_usd numeric(10, 6) not null default 0,

  -- Yapılandırılmış Çıktı (SWOT, Harita/Rakip Tablosu, Kaynak URL'ler vb.)
  result_markdown text,
  result_structured jsonb not null default '{}'::jsonb,
  citations jsonb not null default '[]'::jsonb,
  error_message text,

  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 5. Mahremiyet Korumalı Hibrit & Anlamsal Zihin Ağı Eşleştirme Fonksiyonu (SECURITY INVOKER)
-- Not: SECURITY INVOKER olduğu için çağıran kullanıcının RLS politikalarına %100 tabidir!
create or replace function public.match_related_nodes(
  p_workspace_id uuid,
  p_query_embedding vector(1536),
  p_exclude_node_id uuid default null,
  p_include_vault boolean default false,
  p_similarity_threshold float default 0.65,
  p_match_count int default 8
)
returns table (
  node_id uuid,
  title text,
  node_type text,
  stage text,
  summary text,
  similarity float
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    mn.id as node_id,
    mn.title,
    mn.node_type,
    mn.stage,
    mn.summary,
    (1 - (ne.embedding OPERATOR(public.<=>) p_query_embedding))::float as similarity
  from public.node_embeddings ne
  join public.mind_nodes mn on mn.id = ne.node_id
  where ne.workspace_id = p_workspace_id
    and mn.workspace_id = p_workspace_id
    and mn.allow_ai_processing = true
    and (p_include_vault = true or mn.is_vault = false)
    and (p_exclude_node_id is null or mn.id <> p_exclude_node_id)
    and (1 - (ne.embedding OPERATOR(public.<=>) p_query_embedding)) >= p_similarity_threshold
  order by ne.embedding OPERATOR(public.<=>) p_query_embedding asc
  limit least(greatest(p_match_count, 1), 50);
$$;

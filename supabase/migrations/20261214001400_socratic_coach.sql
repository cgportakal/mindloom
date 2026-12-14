-- ============================================================================
-- Migration: 20261214001400_socratic_coach.sql
-- Açıklama : FR-AI-02 Sokratik 5N1K koçu. Her koç çağrısı maliyet defterine
--            `socratic_coach` türüyle yazılır ve düğümün son seansı hızlı
--            bulunabilmesi için ai_sessions üzerinde bileşik indeks eklenir.
-- ============================================================================

alter table public.ai_analyses
  drop constraint ai_analyses_analysis_type_check;

alter table public.ai_analyses
  add constraint ai_analyses_analysis_type_check
  check (analysis_type in (
    'tier1_enrichment',
    'location_market_research',
    'advisory_board_swot',
    'lean_canvas',
    'action_plan_mvp',
    'weekly_serendipity',
    'media_transcription',
    'media_ocr',
    'semantic_embedding',
    'document_extraction',
    'document_ocr',
    'socratic_coach'
  ));

create index if not exists ai_sessions_node_mode_created_idx
  on public.ai_sessions (node_id, session_mode, created_at desc);

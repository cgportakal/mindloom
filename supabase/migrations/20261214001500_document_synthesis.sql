-- ============================================================================
-- Migration: 20261214001500_document_synthesis.sql
-- Açıklama : FR-VER-04 canlı ana doküman sentezi. Her YZ sentez çağrısı
--            maliyet defterine `document_synthesis` türüyle yazılır; yeni
--            sürüm commit_node_version(author_kind='ai_synthesis') ile üretilir.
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
    'socratic_coach',
    'document_synthesis'
  ));

-- ============================================================================
-- Migration: 20261214001100_document_ocr_analysis_type.sql
-- Açıklama : D2 — Taranmış PDF sayfaları OCR ile metne çevrildiğinde maliyet
--            defterinde ayrı bir analiz türü kullanılır.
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
    'document_ocr'
  ));

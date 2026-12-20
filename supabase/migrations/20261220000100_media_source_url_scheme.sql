-- ============================================================================
-- Migration: 20261220000100_media_source_url_scheme.sql
-- Açıklama : media_items.source_url yalnızca http(s) URL şeması kabul eder.
-- ============================================================================

alter table public.media_items
  add constraint media_items_source_url_scheme
  check (source_url is null or source_url ~ '^https?://');

-- ============================================================================
-- Migration: 20270101000000_media_cover_image_url_scheme.sql
-- Açıklama : media_items.cover_image_url yalnızca http(s) URL şeması kabul eder.
-- ============================================================================

alter table public.media_items
  add constraint media_items_cover_image_url_scheme
  check (cover_image_url is null or cover_image_url ~ '^https?://');

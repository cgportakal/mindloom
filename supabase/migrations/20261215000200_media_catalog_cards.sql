-- ============================================================================
-- Migration: 20261215000200_media_catalog_cards.sql
-- Açıklama : FR-MED-06 Film/dizi/kitap katalog kartları için özet metni ve
--            harici katalog kimliği arama indeksi.
--            TMDB / Google Books / OpenLibrary sonuçları `media_items`
--            üzerindeki mevcut katalog kolonlarına yazılır; özet alanı eklenir.
-- ============================================================================

alter table public.media_items
  add column if not exists summary text;

comment on column public.media_items.summary is
  'Harici katalogdan gelen film/dizi/kitap özeti (FR-MED-06).';

create index if not exists media_items_catalog_lookup_idx
  on public.media_items (external_catalog_source, external_catalog_id);

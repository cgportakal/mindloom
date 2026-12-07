-- ============================================================================
-- Migration: 20261205000100_extensions_and_helpers.sql
-- Açıklama : Çekirdek PostgreSQL eklentileri, dışarıya kapalı `private` şeması,
--            RFC-9562 uyumlu zaman sıralı `uuid_generate_v7()` ve ortak tetikleyiciler.
-- ============================================================================

-- 1. Özel (PostgREST Data API'ye kapalı) güvenlik ve yardımcı şema
-- Not: `private` şeması config.toml'da API dışıdır; `authenticated` yalnızca RLS ve
--      tetikleyicilerin çalışması için şema erişimine sahiptir (`anon` erişemez).
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to postgres, service_role, authenticated;

-- 2. Gerekli eklentiler (Anlamsal vektör araması ve bulanık metin araması)
create extension if not exists vector;
create extension if not exists pg_trgm;

-- 3. RFC-9562 Uyumlu Zaman Sıralı UUIDv7 Üretici
-- Neden: Offline-First mobil yakalamada istemci/sunucu çakışmasız ID üretir ve
--        PostgreSQL B-tree indekslerinde rastgele UUIDv4 parçalanmasını önler.
create or replace function public.uuid_generate_v7()
returns uuid
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_time_ms bigint;
  v_bytes bytea;
begin
  v_time_ms := floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
  v_bytes := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());

  -- İlk 48 bit (6 byte): Unix epoch milisaniye zaman damgası (Big-Endian)
  v_bytes := pg_catalog.set_byte(v_bytes, 0, ((v_time_ms >> 40) & 255)::int);
  v_bytes := pg_catalog.set_byte(v_bytes, 1, ((v_time_ms >> 32) & 255)::int);
  v_bytes := pg_catalog.set_byte(v_bytes, 2, ((v_time_ms >> 24) & 255)::int);
  v_bytes := pg_catalog.set_byte(v_bytes, 3, ((v_time_ms >> 16) & 255)::int);
  v_bytes := pg_catalog.set_byte(v_bytes, 4, ((v_time_ms >> 8) & 255)::int);
  v_bytes := pg_catalog.set_byte(v_bytes, 5, (v_time_ms & 255)::int);

  -- Versiyon bitleri (Byte 6 üst 4 bit = 0111 -> v7)
  v_bytes := pg_catalog.set_byte(v_bytes, 6, (pg_catalog.get_byte(v_bytes, 6) & 15) | 112);
  -- Varyant bitleri (Byte 8 üst 2 bit = 10 -> RFC 9562)
  v_bytes := pg_catalog.set_byte(v_bytes, 8, (pg_catalog.get_byte(v_bytes, 8) & 63) | 128);

  return pg_catalog.encode(v_bytes, 'hex')::uuid;
end;
$$;

-- 4. Ortak `updated_at` zaman damgası güncelleyici tetikleyici fonksiyonu
create or replace function private.tg_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke execute on function private.tg_set_updated_at() from public, anon;
grant execute on function private.tg_set_updated_at() to authenticated, service_role;

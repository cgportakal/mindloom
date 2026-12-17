-- ============================================================================
-- Migration: 20261217000100_production_table_grants.sql
-- Production (Supabase Cloud) tablo yetkileri, servis rolu DML ve saglik RPC'si
-- ============================================================================
-- Bulut projesinde public semasindaki tablolar `postgres` sahipliginde
-- olustugu icin varsayilan yetkiler yalnizca Dxtm veriyor; yerel Supabase'in
-- aksine authenticated/service_role DML yetkileri otomatik gelmiyor.
--
-- 1) Baseline grant'inden sonra eklenen uc tabloya authenticated DML verilir.
-- 2) service_role RLS'i baypas etse de tablo/satir yetkilerine ihtiyac duyar;
--    server-side worker ve edge fonksiyonlari icin tum public tablolarina DML
--    ve sequence kullanimi verilir.
-- 3) Gelecekteki tablolarin production'da ayni bosluga dusmemesi icin
--    postgres rolu adina varsayilan yetkiler hizalanir (RLS satir bazinda korur).
-- 4) /api/health ucu anon tablo okumasi gerektirmeyen health_ping() RPC'sini
--    kullanir; fonksiyon invoker yetkisiyle calisir ve yalnizca 1 dondurur.
-- ============================================================================

-- 1) Baseline sonrasi eklenen tablolar icin authenticated DML tamamlanmasi
grant select, insert, update, delete on public.attachment_highlights to authenticated;
grant select, insert, update, delete on public.push_tokens to authenticated;
grant select, insert, update, delete on public.serendipity_offers to authenticated;

-- 2) Server-side roller icin public tablo ve sequence yetkileri
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- 3) Gelecekteki public tablolari icin varsayilan yetkiler (RLS korumasi acik)
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to authenticated, service_role;

alter default privileges for role postgres in schema public
  grant usage, select on sequences to authenticated, service_role;

-- 4) Production tablo yetkisi gerektirmeyen sabit saglik probu
create or replace function public.health_ping()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select 1;
$$;

revoke all on function public.health_ping() from public;
grant execute on function public.health_ping() to anon, authenticated, service_role;

-- ============================================================================
-- Migration: 20261208000300_m02_billing_ledger_append_only.sql
-- Açıklama : M02 Adım 3 — Workspace plan/kredi alanlarını istemci yazışına
--            kapatır, AI analiz kayıtlarını append-only request/ledger hâline
--            getirir ve versiyon/timeline tarihçesinin istemciden
--            güncellenip silinmesini engeller.
-- ============================================================================

-- 1. Workspace: kullanıcı yalnızca güvenli profil alanlarını değiştirebilir.
--    plan_tier ve monthly_ai_credit_limit_usd entitlement alanlarıdır;
--    yalnızca server-side iş akışı / service role değiştirebilir.
revoke insert on public.workspaces from authenticated;
revoke update on public.workspaces from authenticated;

grant insert (
  owner_id,
  name,
  slug,
  default_locale,
  default_currency,
  default_ai_enabled
) on public.workspaces to authenticated;

grant update (
  name,
  slug,
  default_locale,
  default_currency,
  default_ai_enabled
) on public.workspaces to authenticated;

-- 2. AI analizleri: istemci yalnızca analiz isteği oluşturabilir.
--    Model, token, maliyet, durum ve sonuç alanları server-only kalır.
alter table public.ai_analyses
  alter column provider_model set default 'pending_worker';

revoke insert, update, delete on public.ai_analyses from authenticated;

grant insert (
  workspace_id,
  node_id,
  branch_id,
  requested_by,
  analysis_type
) on public.ai_analyses to authenticated;

drop policy if exists "ai_analyses_update" on public.ai_analyses;
drop policy if exists "ai_analyses_delete" on public.ai_analyses;

-- 3. Versiyon zaman makinesi append-only'dir.
--    Rollback ve sentez yeni bir versiyon olarak yazılır; mevcut commit değişmez.
revoke update, delete on public.node_versions from authenticated;

drop policy if exists "node_versions_update" on public.node_versions;
drop policy if exists "node_versions_delete" on public.node_versions;

-- 4. Kronolojik gelişim akışı append-only'dir.
--    Düzeltme gerekiyorsa yeni timeline kaydı eklenir; kayıt değiştirilmez.
revoke update, delete on public.timeline_entries from authenticated;

drop policy if exists "timeline_entries_update" on public.timeline_entries;
drop policy if exists "timeline_entries_delete" on public.timeline_entries;

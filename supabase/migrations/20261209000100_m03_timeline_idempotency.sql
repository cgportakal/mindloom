-- ============================================================================
-- Migration: 20261209000100_m03_timeline_idempotency.sql
-- Açıklama : M03 audit hardening — capture isteği tekrarlandığında node ile
--            birlikte oluşturulan timeline kaydının da çiftlenmesini engeller.
-- ============================================================================

alter table public.timeline_entries
  add column client_mutation_id text;

alter table public.timeline_entries
  add constraint timeline_entries_node_client_mutation_key
  unique (node_id, client_mutation_id);

-- ============================================================================
-- Migration: 20261214000600_channel_link_lookup.sql
-- Açıklama : Telegram/WhatsApp bağlama kodlarının bot tarafından hızlı
--            doğrulanabilmesi için hash aramasına kısmi indeks.
-- ============================================================================

create index external_identity_link_challenges_hash_idx
  on public.external_identity_link_challenges (channel, challenge_code_hash)
  where consumed_at is null;

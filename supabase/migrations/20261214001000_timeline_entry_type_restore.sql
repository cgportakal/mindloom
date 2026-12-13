-- ============================================================================
-- Migration: 20261214001000_timeline_entry_type_restore.sql
-- Açıklama : Belge alımı migration'ı `timeline_entries_entry_type_check`
--            kısıtını yeniden tanımlarken sürümleme türlerini (version_snapshot,
--            branch_fork, branch_merge) düşürdü. Kısıt tam liste ile onarılır.
-- ============================================================================

alter table public.timeline_entries
  drop constraint timeline_entries_entry_type_check;

alter table public.timeline_entries
  add constraint timeline_entries_entry_type_check
  check (entry_type in (
    'text_note',
    'voice_memo',
    'image_capture',
    'web_clip',
    'ai_insight',
    'socratic_qa',
    'stage_change',
    'version_snapshot',
    'branch_fork',
    'branch_merge',
    'document_capture'
  ));

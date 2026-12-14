-- ============================================================================
-- Migration: 20261214001300_timeline_revision_trigger_auth.sql
-- Açıklama : Revizyon trigger'ının SECURITY DEFINER politikasına uyum:
--            public execute kaldırılır ve auth.uid() doğrulaması eklenir.
-- ============================================================================

create or replace function private.enqueue_node_processing_on_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;

  perform public.enqueue_node_processing(new.node_id);
  return new;
end;
$$;

revoke execute on function private.enqueue_node_processing_on_revision() from public, anon, authenticated;
-- ============================================================================
-- Migration: 20261211000200_versioning_public_api.sql
-- Açıklama : P3 versiyonlama RPC'lerinin PostgREST'e açık ince sarmalayıcıları.
--   Asıl iş mantığı `private` şemasındadır; buradaki fonksiyonlar yalnızca
--   kimlik doğrulamasını doğrulayıp private katmana devreder.
-- ============================================================================

create or replace function public.commit_node_version(
  p_node_id uuid,
  p_title text,
  p_content_md text,
  p_change_summary text default null,
  p_author_kind text default 'user'
)
returns uuid
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  return private.commit_node_version(
    p_node_id, p_title, p_content_md, p_change_summary, p_author_kind
  );
end;
$$;

create or replace function public.rollback_node_version(p_version_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  return private.rollback_node_version(p_version_id);
end;
$$;

create or replace function public.fork_node_branch(
  p_node_id uuid,
  p_from_version_id uuid,
  p_name text,
  p_display_title text,
  p_hypothesis_note text default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  return private.fork_node_branch(
    p_node_id, p_from_version_id, p_name, p_display_title, p_hypothesis_note
  );
end;
$$;

create or replace function public.switch_node_branch(p_branch_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  return private.switch_node_branch(p_branch_id);
end;
$$;

create or replace function public.complete_branch_merge(
  p_source_branch_id uuid,
  p_merged_title text,
  p_merged_content_md text,
  p_change_summary text default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  return private.complete_branch_merge(
    p_source_branch_id, p_merged_title, p_merged_content_md, p_change_summary
  );
end;
$$;

revoke execute on function public.commit_node_version(uuid, text, text, text, text) from public, anon;
revoke execute on function public.rollback_node_version(uuid) from public, anon;
revoke execute on function public.fork_node_branch(uuid, uuid, text, text, text) from public, anon;
revoke execute on function public.switch_node_branch(uuid) from public, anon;
revoke execute on function public.complete_branch_merge(uuid, text, text, text) from public, anon;

grant execute on function public.commit_node_version(uuid, text, text, text, text) to authenticated, service_role;
grant execute on function public.rollback_node_version(uuid) to authenticated, service_role;
grant execute on function public.fork_node_branch(uuid, uuid, text, text, text) to authenticated, service_role;
grant execute on function public.switch_node_branch(uuid) to authenticated, service_role;
grant execute on function public.complete_branch_merge(uuid, text, text, text) to authenticated, service_role;

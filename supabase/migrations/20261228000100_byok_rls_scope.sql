-- ============================================================================
-- Migration: 20261228000100_byok_rls_scope.sql
-- Description: PKG-09 database/API security hardening:
--   1. Person-scoped BYOK RLS, column grants (vault_secret_id hidden),
--      per-user credential uniqueness and p_workspace_id membership checks.
--   2. Transactional attachment capture RPC for document/video upload routes.
--   3. Remove authenticated default table/sequence DML privileges so new tables
--      must receive explicit table-level grants.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. BYOK credentials: person-scoped model
-- ----------------------------------------------------------------------------
alter table public.user_ai_credentials
  drop constraint if exists user_ai_credentials_workspace_id_provider_key;

alter table public.user_ai_credentials
  add constraint user_ai_credentials_created_by_provider_key
  unique (created_by, provider);

-- Hide vault_secret_id from Data API clients. Table-level SELECT would still
-- expose every column, so authenticated receives explicit safe columns only.
revoke select, insert, update, delete on public.user_ai_credentials
  from public, anon, authenticated;

grant select (
  id,
  workspace_id,
  created_by,
  provider,
  key_label,
  masked_hint,
  model,
  is_active,
  created_at,
  updated_at
) on public.user_ai_credentials to authenticated;

drop policy if exists "ai_credentials_select_member" on public.user_ai_credentials;
drop policy if exists "ai_credentials_select_own" on public.user_ai_credentials;
create policy "ai_credentials_select_own" on public.user_ai_credentials
  for select to authenticated
  using (
    created_by = (select auth.uid())
    and (select private.is_workspace_member(workspace_id))
  );

drop policy if exists "ai_credentials_insert_writer" on public.user_ai_credentials;
drop policy if exists "ai_credentials_insert_own" on public.user_ai_credentials;
create policy "ai_credentials_insert_own" on public.user_ai_credentials
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
  );

drop policy if exists "ai_credentials_update_writer" on public.user_ai_credentials;
drop policy if exists "ai_credentials_update_own" on public.user_ai_credentials;
create policy "ai_credentials_update_own" on public.user_ai_credentials
  for update to authenticated
  using (
    created_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
  )
  with check (
    created_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
  );

drop policy if exists "ai_credentials_delete_writer" on public.user_ai_credentials;
drop policy if exists "ai_credentials_delete_own" on public.user_ai_credentials;
create policy "ai_credentials_delete_own" on public.user_ai_credentials
  for delete to authenticated
  using (
    created_by = (select auth.uid())
    and (select private.has_workspace_write_access(workspace_id))
  );

-- New RPC signatures require an explicit workspace. p_workspace_id is checked
-- against workspace membership, and all writes/deletes are scoped to the
-- caller's own created_by row.
drop function if exists public.save_ai_credential(text, text, text, text);
drop function if exists public.delete_ai_credential(text);
drop function if exists private.write_user_ai_credential(text, text, text, text);
drop function if exists private.delete_user_ai_credential(text);

create or replace function private.write_user_ai_credential(
  p_workspace_id uuid,
  p_provider text,
  p_key text,
  p_label text,
  p_model text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_provider text := lower(btrim(coalesce(p_provider, '')));
  v_key text := btrim(coalesce(p_key, ''));
  v_label text;
  v_model text;
  v_secret uuid;
  v_name text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  if p_workspace_id is null then
    raise exception 'WORKSPACE_REQUIRED' using errcode = 'P0001';
  end if;

  if not private.has_workspace_write_access(p_workspace_id) then
    raise exception 'WORKSPACE_FORBIDDEN' using errcode = 'P0001';
  end if;

  if v_provider not in ('openrouter', 'openai', 'gemini', 'anthropic', 'deepgram', 'tavily') then
    raise exception 'INVALID_PROVIDER' using errcode = 'P0001';
  end if;

  if length(v_key) < 16 or length(v_key) > 512 then
    raise exception 'INVALID_KEY' using errcode = 'P0001';
  end if;

  v_label := coalesce(nullif(btrim(coalesce(p_label, '')), ''), v_provider);
  v_model := nullif(btrim(coalesce(p_model, '')), '');
  v_name := 'mindloom:' || v_provider || ':' || v_uid::text;

  select c.vault_secret_id into v_secret
  from public.user_ai_credentials c
  where c.created_by = v_uid
    and c.provider = v_provider
  limit 1;

  if v_secret is null then
    v_secret := vault.create_secret(v_key, v_name, 'MindLoom BYOK');

    insert into public.user_ai_credentials (
      workspace_id,
      created_by,
      provider,
      key_label,
      masked_hint,
      vault_secret_id,
      model,
      is_active
    ) values (
      p_workspace_id,
      v_uid,
      v_provider,
      v_label,
      '****' || pg_catalog.right(v_key, 4),
      v_secret,
      v_model,
      true
    );
  else
    perform vault.update_secret(v_secret, v_key, v_name, 'MindLoom BYOK');

    update public.user_ai_credentials
    set workspace_id = p_workspace_id,
        key_label = v_label,
        masked_hint = '****' || pg_catalog.right(v_key, 4),
        model = v_model,
        is_active = true
    where created_by = v_uid
      and provider = v_provider;
  end if;
end;
$$;

revoke execute on function private.write_user_ai_credential(uuid, text, text, text, text)
  from public, anon;
grant execute on function private.write_user_ai_credential(uuid, text, text, text, text)
  to authenticated;

create or replace function private.delete_user_ai_credential(
  p_workspace_id uuid,
  p_provider text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_provider text := lower(btrim(coalesce(p_provider, '')));
  v_secret uuid;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  if p_workspace_id is null then
    raise exception 'WORKSPACE_REQUIRED' using errcode = 'P0001';
  end if;

  if not private.has_workspace_write_access(p_workspace_id) then
    raise exception 'WORKSPACE_FORBIDDEN' using errcode = 'P0001';
  end if;

  select c.vault_secret_id into v_secret
  from public.user_ai_credentials c
  where c.created_by = v_uid
    and c.provider = v_provider
    and c.workspace_id = p_workspace_id
  limit 1;

  if v_secret is null then
    return;
  end if;

  delete from public.user_ai_credentials
  where created_by = v_uid
    and provider = v_provider
    and workspace_id = p_workspace_id;

  delete from vault.secrets where id = v_secret;
end;
$$;

revoke execute on function private.delete_user_ai_credential(uuid, text)
  from public, anon;
grant execute on function private.delete_user_ai_credential(uuid, text)
  to authenticated;

create or replace function public.save_ai_credential(
  p_workspace_id uuid,
  p_provider text,
  p_key text,
  p_label text default null,
  p_model text default null
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.write_user_ai_credential($1, $2, $3, $4, $5);
$$;

create or replace function public.delete_ai_credential(
  p_workspace_id uuid,
  p_provider text
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.delete_user_ai_credential($1, $2);
$$;

revoke execute on function public.save_ai_credential(uuid, text, text, text, text)
  from public, anon;
revoke execute on function public.delete_ai_credential(uuid, text)
  from public, anon;
grant execute on function public.save_ai_credential(uuid, text, text, text, text)
  to authenticated;
grant execute on function public.delete_ai_credential(uuid, text)
  to authenticated;

-- ----------------------------------------------------------------------------
-- 2. Atomic document/video attachment capture RPC
-- ----------------------------------------------------------------------------
create or replace function private.create_attachment_capture(
  p_workspace_id uuid,
  p_node_id uuid,
  p_client_mutation_id text,
  p_kind text,
  p_body_md text,
  p_storage_path text,
  p_mime_type text,
  p_original_file_name text,
  p_file_size_bytes bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_kind text := lower(btrim(coalesce(p_kind, '')));
  v_entry_type text;
  v_bucket_id text;
  v_mutation_id text := btrim(coalesce(p_client_mutation_id, ''));
  v_storage_path text := btrim(coalesce(p_storage_path, ''));
  v_mime_type text := btrim(coalesce(p_mime_type, ''));
  v_timeline_id uuid;
  v_attachment_id uuid;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  if p_workspace_id is null or p_node_id is null then
    raise exception 'INVALID_CAPTURE_REQUEST' using errcode = 'P0001';
  end if;

  if v_kind = 'document' then
    v_entry_type := 'document_capture';
    v_bucket_id := 'documents';
  elsif v_kind = 'video' then
    v_entry_type := 'video_capture';
    v_bucket_id := 'video-captures';
  else
    raise exception 'INVALID_CAPTURE_KIND' using errcode = 'P0001';
  end if;

  if length(v_mutation_id) = 0 or length(v_mutation_id) > 128 then
    raise exception 'INVALID_CAPTURE_REQUEST' using errcode = 'P0001';
  end if;

  if length(v_mime_type) = 0 or coalesce(p_file_size_bytes, -1) < 0 then
    raise exception 'INVALID_CAPTURE_REQUEST' using errcode = 'P0001';
  end if;

  if v_storage_path = ''
     or v_storage_path not like (p_workspace_id::text || '/' || p_node_id::text || '/%') then
    raise exception 'INVALID_CAPTURE_REQUEST' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
    from public.mind_nodes mn
    where mn.id = p_node_id
      and mn.workspace_id = p_workspace_id
      and mn.created_by = v_uid
  ) then
    raise exception 'NODE_NOT_FOUND' using errcode = 'P0001';
  end if;

  insert into public.timeline_entries (
    id,
    workspace_id,
    node_id,
    created_by,
    client_mutation_id,
    entry_type,
    body_md,
    structured_payload
  ) values (
    public.uuid_generate_v7(),
    p_workspace_id,
    p_node_id,
    v_uid,
    v_mutation_id,
    v_entry_type,
    coalesce(p_body_md, ''),
    pg_catalog.jsonb_build_object('capture_kind', v_kind)
  )
  returning id into v_timeline_id;

  insert into public.attachments (
    id,
    workspace_id,
    node_id,
    timeline_entry_id,
    uploaded_by,
    bucket_id,
    storage_path,
    mime_type,
    original_file_name,
    file_size_bytes
  ) values (
    public.uuid_generate_v7(),
    p_workspace_id,
    p_node_id,
    v_timeline_id,
    v_uid,
    v_bucket_id,
    v_storage_path,
    v_mime_type,
    nullif(btrim(coalesce(p_original_file_name, '')), ''),
    p_file_size_bytes
  )
  returning id into v_attachment_id;

  return pg_catalog.jsonb_build_object(
    'timeline_entry_id', v_timeline_id,
    'attachment_id', v_attachment_id
  );
end;
$$;

revoke execute on function private.create_attachment_capture(
  uuid, uuid, text, text, text, text, text, text, bigint
) from public, anon;
grant execute on function private.create_attachment_capture(
  uuid, uuid, text, text, text, text, text, text, bigint
) to authenticated;

create or replace function public.create_attachment_capture(
  p_workspace_id uuid,
  p_node_id uuid,
  p_client_mutation_id text,
  p_kind text,
  p_body_md text,
  p_storage_path text,
  p_mime_type text,
  p_original_file_name text,
  p_file_size_bytes bigint
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.create_attachment_capture(
    $1, $2, $3, $4, $5, $6, $7, $8, $9
  );
$$;

revoke execute on function public.create_attachment_capture(
  uuid, uuid, text, text, text, text, text, text, bigint
) from public, anon;
grant execute on function public.create_attachment_capture(
  uuid, uuid, text, text, text, text, text, text, bigint
) to authenticated;

-- ----------------------------------------------------------------------------
-- 3. Remove implicit authenticated DML defaults
-- ----------------------------------------------------------------------------
-- service_role keeps its operational defaults. authenticated must receive
-- explicit table/column grants, and RLS remains mandatory on every table.
alter default privileges for role postgres in schema public
  revoke select, insert, update, delete on tables from authenticated;

alter default privileges for role postgres in schema public
  revoke usage, select on sequences from authenticated;

-- ALTER DEFAULT PRIVILEGES predictably strips only the named privileges; clear
-- any remaining table/sequence privileges (e.g. sequence UPDATE, TRUNCATE)
-- that platform bootstrap defaults may also have granted to authenticated.
alter default privileges for role postgres in schema public
  revoke all on tables from authenticated;

alter default privileges for role postgres in schema public
  revoke all on sequences from authenticated;

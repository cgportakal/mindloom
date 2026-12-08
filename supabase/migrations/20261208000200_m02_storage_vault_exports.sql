-- ============================================================================
-- Migration: 20261208000200_m02_storage_vault_exports.sql
-- Açıklama : M02 Adım 2 — Supabase Storage erişimini workspace üyeliğinden
--            parent-node iznine taşıyar. Capture bucket'ları için
--            `{workspace_id}/{node_id}/...`, export bucket'ı için
--            `{workspace_id}/{user_id}/...` path sözleşmesi zorunlu kılınır.
-- ============================================================================

-- 1. Depolama bucket'ları kesinlikle private kalmalıdır.
do $$
begin
  if exists (
    select 1
    from storage.buckets b
    where b.id in ('audio-notes', 'visual-captures', 'article-snapshots', 'exports')
      and b.public = true
  ) then
    raise exception 'MINDLOOM_STORAGE_BUCKET_PUBLIC_ERROR: MindLoom buckets must remain private';
  end if;
end;
$$;

-- 2. Capture bucket'ları: parent node erişimi (Vault sahipliği dahil) zorunlu.
create or replace function private.can_read_storage_capture(p_object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_folders text[];
begin
  v_folders := storage.foldername(p_object_name);

  if coalesce(array_length(v_folders, 1), 0) < 2 then
    return false;
  end if;

  if v_folders[1] !~ '^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$' then
    return false;
  end if;

  if v_folders[2] !~ '^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$' then
    return false;
  end if;

  return (select auth.uid()) is not null
     and private.can_read_mind_node_in_workspace(v_folders[2]::uuid, v_folders[1]::uuid);
end;
$$;

create or replace function private.can_write_storage_capture(p_object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_folders text[];
begin
  v_folders := storage.foldername(p_object_name);

  if coalesce(array_length(v_folders, 1), 0) < 2 then
    return false;
  end if;

  if v_folders[1] !~ '^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$' then
    return false;
  end if;

  if v_folders[2] !~ '^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$' then
    return false;
  end if;

  return (select auth.uid()) is not null
     and private.can_write_mind_node_in_workspace(v_folders[2]::uuid, v_folders[1]::uuid);
end;
$$;

-- 3. Export bucket'ı: arşiv yalnızca üreten kullanıcıya açıktır.
create or replace function private.can_read_storage_export(p_object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_folders text[];
begin
  v_folders := storage.foldername(p_object_name);

  if coalesce(array_length(v_folders, 1), 0) < 2 then
    return false;
  end if;

  if v_folders[1] !~ '^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$' then
    return false;
  end if;

  if v_folders[2] !~ '^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$' then
    return false;
  end if;

  return exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = v_folders[1]::uuid
      and wm.user_id = (select auth.uid())
  )
  and v_folders[2]::uuid = (select auth.uid());
end;
$$;

create or replace function private.can_write_storage_export(p_object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_folders text[];
begin
  v_folders := storage.foldername(p_object_name);

  if coalesce(array_length(v_folders, 1), 0) < 2 then
    return false;
  end if;

  if v_folders[1] !~ '^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$' then
    return false;
  end if;

  if v_folders[2] !~ '^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$' then
    return false;
  end if;

  return exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = v_folders[1]::uuid
      and wm.user_id = (select auth.uid())
      and wm.role in ('owner', 'admin', 'editor')
  )
  and v_folders[2]::uuid = (select auth.uid());
end;
$$;

revoke execute on function private.can_read_storage_capture(text) from public, anon;
revoke execute on function private.can_write_storage_capture(text) from public, anon;
revoke execute on function private.can_read_storage_export(text) from public, anon;
revoke execute on function private.can_write_storage_export(text) from public, anon;

grant execute on function private.can_read_storage_capture(text) to authenticated, service_role;
grant execute on function private.can_write_storage_capture(text) to authenticated, service_role;
grant execute on function private.can_read_storage_export(text) to authenticated, service_role;
grant execute on function private.can_write_storage_export(text) to authenticated, service_role;

-- 4. Storage politikaları: capture path'leri parent-node, export path'leri
--    kullanıcı bazlı yetkilendirme ile korunur.
drop policy if exists "mindloom_storage_select" on storage.objects;
drop policy if exists "mindloom_storage_insert" on storage.objects;
drop policy if exists "mindloom_storage_update" on storage.objects;
drop policy if exists "mindloom_storage_delete" on storage.objects;

create policy "mindloom_storage_select" on storage.objects
  for select to authenticated
  using (
    (
      bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots')
      and (select private.can_read_storage_capture(name))
    )
    or (
      bucket_id = 'exports'
      and (select private.can_read_storage_export(name))
    )
  );

create policy "mindloom_storage_insert" on storage.objects
  for insert to authenticated
  with check (
    (
      bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots')
      and (select private.can_write_storage_capture(name))
    )
    or (
      bucket_id = 'exports'
      and (select private.can_write_storage_export(name))
    )
  );

create policy "mindloom_storage_update" on storage.objects
  for update to authenticated
  using (
    (
      bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots')
      and (select private.can_write_storage_capture(name))
    )
    or (
      bucket_id = 'exports'
      and (select private.can_write_storage_export(name))
    )
  )
  with check (
    (
      bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots')
      and (select private.can_write_storage_capture(name))
    )
    or (
      bucket_id = 'exports'
      and (select private.can_write_storage_export(name))
    )
  );

create policy "mindloom_storage_delete" on storage.objects
  for delete to authenticated
  using (
    (
      bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots')
      and (select private.can_write_storage_capture(name))
    )
    or (
      bucket_id = 'exports'
      and (select private.can_write_storage_export(name))
    )
  );

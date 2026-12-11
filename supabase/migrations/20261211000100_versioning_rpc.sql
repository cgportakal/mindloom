-- ============================================================================
-- Migration: 20261211000100_versioning_rpc.sql
-- Açıklama : P3 — Git-DAG versiyonlama RPC'leri.
--   * Doküman kaydetme, rollback, dallanma, dal geçişi ve birleştirme işlemleri
--     tek bir atomik security-definer fonksiyonda toplanır.
--   * `mind_nodes.current_content_md` her zaman aktif dalın baş versiyonunu
--     yansıtır; böylece versiyon ile canlı doküman arasında drift oluşmaz.
--   * Yeni timeline türleri: version_snapshot, branch_fork, branch_merge.
-- ============================================================================

-- 1. Timeline türlerini genişlet
alter table public.timeline_entries
  drop constraint timeline_entries_entry_type_check;

alter table public.timeline_entries
  add constraint timeline_entries_entry_type_check
  check (
    entry_type in (
      'text_note',
      'voice_memo',
      'image_capture',
      'web_clip',
      'ai_insight',
      'socratic_qa',
      'stage_change',
      'version_snapshot',
      'branch_fork',
      'branch_merge'
    )
  );

-- 2. Bir düğümde yalnızca tek varsayılan (main) dal olabilir
create unique index if not exists node_branches_one_default_per_node
  on public.node_branches (node_id)
  where is_default;

-- 3. Yardımcı: kimlik doğrulaması ve düğüm sahipliği
create or replace function private.assert_node_owner(p_node_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
    from public.mind_nodes
    where id = p_node_id
      and created_by = v_user_id
  ) then
    raise exception 'NODE_NOT_FOUND' using errcode = 'P0001';
  end if;

  return v_user_id;
end;
$$;

-- 4. Doküman kaydetme → yeni versiyon (içerik aynıysa no-op)
create or replace function private.commit_node_version(
  p_node_id uuid,
  p_title text,
  p_content_md text,
  p_change_summary text default null,
  p_author_kind text default 'user'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_node public.mind_nodes%rowtype;
  v_head public.node_versions%rowtype;
  v_head_id uuid;
  v_version_id uuid := public.uuid_generate_v7();
  v_next_number integer;
  v_title text := coalesce(p_title, '');
  v_content text := coalesce(p_content_md, '');
  v_summary text;
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  v_user_id := private.assert_node_owner(p_node_id);

  if p_author_kind not in ('user', 'ai_synthesis') then
    raise exception 'INVALID_AUTHOR_KIND' using errcode = 'P0001';
  end if;

  select *
  into v_node
  from public.mind_nodes
  where id = p_node_id
  for update;

  if v_node.active_branch_id is null then
    raise exception 'BRANCH_MISSING' using errcode = 'P0001';
  end if;

  select head_version_id
  into v_head_id
  from public.node_branches
  where id = v_node.active_branch_id
  for update;

  if v_head_id is null then
    raise exception 'BRANCH_MISSING' using errcode = 'P0001';
  end if;

  select *
  into v_head
  from public.node_versions
  where id = v_head_id;

  -- Aynı içerik tekrar kaydedilirse gürültü versiyonu üretme
  if v_head.title_snapshot = v_title
     and v_head.content_md_snapshot = v_content then
    return v_head.id;
  end if;

  v_next_number := v_head.version_number + 1;
  v_summary := coalesce(
    nullif(btrim(p_change_summary), ''),
    case
      when p_author_kind = 'ai_synthesis' then 'YZ sentezi uygulandı'
      else 'İçerik güncellendi'
    end
  );

  insert into public.node_versions (
    id, workspace_id, node_id, branch_id, parent_version_id, created_by,
    version_number, author_kind, title_snapshot, content_md_snapshot,
    metadata_snapshot, change_summary
  ) values (
    v_version_id, v_node.workspace_id, p_node_id, v_node.active_branch_id,
    v_head.id, v_user_id, v_next_number, p_author_kind, v_title, v_content,
    v_node.metadata, v_summary
  );

  update public.node_branches
  set head_version_id = v_version_id
  where id = v_node.active_branch_id;

  update public.mind_nodes
  set title = v_title,
      current_content_md = v_content,
      last_touched_at = now()
  where id = p_node_id;

  insert into public.timeline_entries (
    workspace_id, node_id, branch_id, created_by, entry_type, body_md, structured_payload
  ) values (
    v_node.workspace_id, p_node_id, v_node.active_branch_id, v_user_id,
    'version_snapshot', '',
    jsonb_build_object(
      'version_id', v_version_id,
      'version_number', v_next_number,
      'author_kind', p_author_kind,
      'change_summary', v_summary
    )
  );

  return v_version_id;
end;
$$;

-- 5. Eski bir versiyona dönüş → kopya yeni versiyon (veri kaybı yok)
create or replace function private.rollback_node_version(p_version_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target public.node_versions%rowtype;
  v_node public.mind_nodes%rowtype;
  v_head public.node_versions%rowtype;
  v_head_id uuid;
  v_version_id uuid := public.uuid_generate_v7();
  v_next_number integer;
  v_user_id uuid;
  v_summary text;
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  select v.*
  into v_target
  from public.node_versions v
  where v.id = p_version_id;

  if v_target.id is null then
    raise exception 'VERSION_NOT_FOUND' using errcode = 'P0001';
  end if;

  v_user_id := private.assert_node_owner(v_target.node_id);

  select *
  into v_node
  from public.mind_nodes
  where id = v_target.node_id
  for update;

  if v_node.active_branch_id is null then
    raise exception 'BRANCH_MISSING' using errcode = 'P0001';
  end if;

  select head_version_id
  into v_head_id
  from public.node_branches
  where id = v_node.active_branch_id
  for update;

  if v_head_id is null then
    raise exception 'BRANCH_MISSING' using errcode = 'P0001';
  end if;

  select *
  into v_head
  from public.node_versions
  where id = v_head_id;

  v_next_number := v_head.version_number + 1;
  v_summary := 'v' || v_target.version_number::text || ' sürümüne geri dönüş';

  insert into public.node_versions (
    id, workspace_id, node_id, branch_id, parent_version_id, created_by,
    version_number, author_kind, title_snapshot, content_md_snapshot,
    metadata_snapshot, change_summary
  ) values (
    v_version_id, v_node.workspace_id, v_node.id, v_node.active_branch_id,
    v_head.id, v_user_id, v_next_number, 'rollback', v_target.title_snapshot,
    v_target.content_md_snapshot, v_target.metadata_snapshot, v_summary
  );

  update public.node_branches
  set head_version_id = v_version_id
  where id = v_node.active_branch_id;

  update public.mind_nodes
  set title = v_target.title_snapshot,
      current_content_md = v_target.content_md_snapshot,
      metadata = v_target.metadata_snapshot,
      last_touched_at = now()
  where id = v_node.id;

  insert into public.timeline_entries (
    workspace_id, node_id, branch_id, created_by, entry_type, body_md, structured_payload
  ) values (
    v_node.workspace_id, v_node.id, v_node.active_branch_id, v_user_id,
    'version_snapshot', '',
    jsonb_build_object(
      'version_id', v_version_id,
      'version_number', v_next_number,
      'author_kind', 'rollback',
      'change_summary', v_summary,
      'rollback_of_version_id', v_target.id,
      'rollback_of_version_number', v_target.version_number
    )
  );

  return v_version_id;
end;
$$;

-- 6. Senaryo dalı oluştur (fork) → kaynak sürümün kopyasıyla v1
create or replace function private.fork_node_branch(
  p_node_id uuid,
  p_from_version_id uuid,
  p_name text,
  p_display_title text,
  p_hypothesis_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_node public.mind_nodes%rowtype;
  v_source public.node_versions%rowtype;
  v_branch_id uuid := public.uuid_generate_v7();
  v_version_id uuid := public.uuid_generate_v7();
  v_name text := btrim(coalesce(p_name, ''));
  v_title text := btrim(coalesce(p_display_title, ''));
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  v_user_id := private.assert_node_owner(p_node_id);

  if v_name = '' or v_title = '' then
    raise exception 'INVALID_BRANCH_NAME' using errcode = 'P0001';
  end if;

  if char_length(v_name) > 80 or char_length(v_title) > 200 then
    raise exception 'INVALID_BRANCH_NAME' using errcode = 'P0001';
  end if;

  select *
  into v_source
  from public.node_versions
  where id = p_from_version_id
    and node_id = p_node_id;

  if v_source.id is null then
    raise exception 'VERSION_NOT_FOUND' using errcode = 'P0001';
  end if;

  select *
  into v_node
  from public.mind_nodes
  where id = p_node_id
  for update;

  begin
    insert into public.node_branches (
      id, workspace_id, node_id, created_by, name, display_title,
      hypothesis_note, is_default, status, forked_from_version_id
    ) values (
      v_branch_id, v_node.workspace_id, p_node_id, v_user_id, v_name, v_title,
      nullif(btrim(p_hypothesis_note), ''), false, 'active', v_source.id
    );
  exception
    when unique_violation then
      raise exception 'BRANCH_NAME_TAKEN' using errcode = 'P0001';
  end;

  insert into public.node_versions (
    id, workspace_id, node_id, branch_id, parent_version_id, created_by,
    version_number, author_kind, title_snapshot, content_md_snapshot,
    metadata_snapshot, change_summary
  ) values (
    v_version_id, v_node.workspace_id, p_node_id, v_branch_id, v_source.id,
    v_user_id, 1, 'user', v_source.title_snapshot, v_source.content_md_snapshot,
    v_source.metadata_snapshot, 'Daldan kopyalandı (v' || v_source.version_number::text || ')'
  );

  update public.node_branches
  set head_version_id = v_version_id
  where id = v_branch_id;

  update public.mind_nodes
  set active_branch_id = v_branch_id,
      title = v_source.title_snapshot,
      current_content_md = v_source.content_md_snapshot,
      metadata = v_source.metadata_snapshot,
      last_touched_at = now()
  where id = p_node_id;

  insert into public.timeline_entries (
    workspace_id, node_id, branch_id, created_by, entry_type, body_md, structured_payload
  ) values (
    v_node.workspace_id, p_node_id, v_branch_id, v_user_id,
    'branch_fork', '',
    jsonb_build_object(
      'branch_id', v_branch_id,
      'branch_name', v_name,
      'from_version_id', v_source.id,
      'from_version_number', v_source.version_number
    )
  );

  return v_branch_id;
end;
$$;

-- 7. Aktif dalı değiştir → canlı doküman yeni dalın başına döner
create or replace function private.switch_node_branch(p_branch_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_branch public.node_branches%rowtype;
  v_head public.node_versions%rowtype;
  v_node public.mind_nodes%rowtype;
  v_user_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  select b.*
  into v_branch
  from public.node_branches b
  where b.id = p_branch_id;

  if v_branch.id is null then
    raise exception 'BRANCH_NOT_FOUND' using errcode = 'P0001';
  end if;

  v_user_id := private.assert_node_owner(v_branch.node_id);

  if v_branch.status <> 'active' then
    raise exception 'BRANCH_INACTIVE' using errcode = 'P0001';
  end if;

  select *
  into v_node
  from public.mind_nodes
  where id = v_branch.node_id
  for update;

  select *
  into v_head
  from public.node_versions
  where id = v_branch.head_version_id;

  if v_head.id is null then
    raise exception 'BRANCH_MISSING' using errcode = 'P0001';
  end if;

  update public.mind_nodes
  set active_branch_id = v_branch.id,
      title = v_head.title_snapshot,
      current_content_md = v_head.content_md_snapshot,
      metadata = v_head.metadata_snapshot,
      last_touched_at = now()
  where id = v_branch.node_id;

  return v_head.id;
end;
$$;

-- 8. Dal birleştirmeyi tamamla → hedef dala yeni versiyon, kaynak dalı kapat
create or replace function private.complete_branch_merge(
  p_source_branch_id uuid,
  p_merged_title text,
  p_merged_content_md text,
  p_change_summary text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source public.node_branches%rowtype;
  v_node public.mind_nodes%rowtype;
  v_target public.node_branches%rowtype;
  v_head public.node_versions%rowtype;
  v_version_id uuid := public.uuid_generate_v7();
  v_next_number integer;
  v_user_id uuid;
  v_summary text;
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  select b.*
  into v_source
  from public.node_branches b
  where b.id = p_source_branch_id;

  if v_source.id is null then
    raise exception 'BRANCH_NOT_FOUND' using errcode = 'P0001';
  end if;

  v_user_id := private.assert_node_owner(v_source.node_id);

  if v_source.status <> 'active' then
    raise exception 'SOURCE_NOT_ACTIVE' using errcode = 'P0001';
  end if;

  select *
  into v_node
  from public.mind_nodes
  where id = v_source.node_id
  for update;

  if v_node.active_branch_id is null or v_node.active_branch_id = v_source.id then
    raise exception 'SAME_BRANCH' using errcode = 'P0001';
  end if;

  select *
  into v_target
  from public.node_branches
  where id = v_node.active_branch_id
  for update;

  select *
  into v_head
  from public.node_versions
  where id = v_target.head_version_id;

  if v_head.id is null then
    raise exception 'BRANCH_MISSING' using errcode = 'P0001';
  end if;

  v_next_number := v_head.version_number + 1;
  v_summary := coalesce(
    nullif(btrim(p_change_summary), ''),
    'Birleştirme: ' || v_source.display_title
  );

  insert into public.node_versions (
    id, workspace_id, node_id, branch_id, parent_version_id, created_by,
    version_number, author_kind, title_snapshot, content_md_snapshot,
    metadata_snapshot, change_summary
  ) values (
    v_version_id, v_node.workspace_id, v_node.id, v_target.id, v_head.id,
    v_user_id, v_next_number, 'user', coalesce(p_merged_title, ''),
    coalesce(p_merged_content_md, ''), v_head.metadata_snapshot, v_summary
  );

  update public.node_branches
  set head_version_id = v_version_id
  where id = v_target.id;

  update public.node_branches
  set status = 'merged'
  where id = v_source.id;

  update public.mind_nodes
  set title = coalesce(p_merged_title, ''),
      current_content_md = coalesce(p_merged_content_md, ''),
      last_touched_at = now()
  where id = v_node.id;

  insert into public.timeline_entries (
    workspace_id, node_id, branch_id, created_by, entry_type, body_md, structured_payload
  ) values (
    v_node.workspace_id, v_node.id, v_target.id, v_user_id,
    'branch_merge', '',
    jsonb_build_object(
      'source_branch_id', v_source.id,
      'source_branch_name', v_source.name,
      'target_branch_id', v_target.id,
      'version_id', v_version_id,
      'version_number', v_next_number,
      'change_summary', v_summary
    )
  );

  return v_version_id;
end;
$$;

-- 9. Yetkiler: yalnızca authenticated/service_role
revoke execute on function private.assert_node_owner(uuid) from public, anon;
revoke execute on function private.commit_node_version(uuid, text, text, text, text) from public, anon;
revoke execute on function private.rollback_node_version(uuid) from public, anon;
revoke execute on function private.fork_node_branch(uuid, uuid, text, text, text) from public, anon;
revoke execute on function private.switch_node_branch(uuid) from public, anon;
revoke execute on function private.complete_branch_merge(uuid, text, text, text) from public, anon;

grant execute on function private.commit_node_version(uuid, text, text, text, text) to authenticated, service_role;
grant execute on function private.rollback_node_version(uuid) to authenticated, service_role;
grant execute on function private.fork_node_branch(uuid, uuid, text, text, text) to authenticated, service_role;
grant execute on function private.switch_node_branch(uuid) to authenticated, service_role;
grant execute on function private.complete_branch_merge(uuid, text, text, text) to authenticated, service_role;

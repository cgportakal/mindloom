-- ============================================================================
-- Migration: 20261221000100_p1_sql_security.sql
-- Açıklama : P1-1b güvenlik düzeltmeleri —
--            1. Telegram bağlama challenge tüketimini tek atomik UPDATE'e indirir.
--            2. BYOK kimlik bilgisi güncelleme/silme sahiplik sınırlarını sıkılaştırır.
-- ============================================================================

-- 1. Atomik Telegram link challenge tüketimi (service_role-only RPC).
--    Aynı kodla eşzamanlı iki istekten yalnızca biri satır döndürebilir.
create or replace function public.consume_link_challenge(
  p_channel text,
  p_challenge_code_hash text,
  p_external_user_id text,
  p_external_username text default null
)
returns table (challenge_id uuid, workspace_id uuid, user_id uuid)
language sql
security invoker
set search_path = ''
as $$
  update public.external_identity_link_challenges as c
  set consumed_at = now(),
      external_user_id = p_external_user_id,
      external_username = p_external_username
  where c.channel = btrim(coalesce(p_channel, ''))
    and c.challenge_code_hash = coalesce(p_challenge_code_hash, '')
    and coalesce(p_challenge_code_hash, '') <> ''
    and c.consumed_at is null
    and c.expires_at > now()
  returning c.id, c.workspace_id, c.user_id;
$$;

revoke all on function public.consume_link_challenge(text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.consume_link_challenge(text, text, text, text)
  to service_role;
grant select, update on public.external_identity_link_challenges to service_role;

-- 2. BYOK: istemci yalnızca RPC üzerinden yazar; doğrudan tablo DML'i kapalıdır.
revoke insert, update, delete on public.user_ai_credentials from public, anon, authenticated;

-- 2a. Güncelleme yalnızca kaydı oluşturan kullanıcı tarafından yapılabilir;
--     başka bir kullanıcının sahip olduğu sağlayıcı kaydı devralınamaz.
create or replace function private.write_user_ai_credential(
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
  v_workspace uuid;
  v_secret uuid;
  v_owner uuid;
  v_name text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if v_provider not in ('openrouter', 'openai', 'gemini', 'anthropic', 'deepgram', 'tavily') then
    raise exception 'INVALID_PROVIDER';
  end if;

  if length(v_key) < 16 or length(v_key) > 512 then
    raise exception 'INVALID_KEY';
  end if;

  select w.id into v_workspace
  from public.workspaces w
  where w.owner_id = v_uid
  limit 1;

  if v_workspace is null then
    select wm.workspace_id into v_workspace
    from public.workspace_members wm
    where wm.user_id = v_uid and wm.role in ('owner', 'editor')
    limit 1;
  end if;

  if v_workspace is null then
    raise exception 'WORKSPACE_NOT_FOUND';
  end if;

  v_label := coalesce(nullif(btrim(coalesce(p_label, '')), ''), v_provider);
  v_model := nullif(btrim(coalesce(p_model, '')), '');
  v_name := 'mindloom:' || v_provider || ':' || v_uid::text;

  select c.vault_secret_id, c.created_by into v_secret, v_owner
  from public.user_ai_credentials c
  where c.workspace_id = v_workspace and c.provider = v_provider
  limit 1;

  if v_secret is null then
    v_secret := vault.create_secret(v_key, v_name, 'MindLoom BYOK');

    insert into public.user_ai_credentials (
      workspace_id, created_by, provider, key_label, masked_hint, vault_secret_id, model, is_active
    ) values (
      v_workspace, v_uid, v_provider, v_label,
      '****' || pg_catalog.right(v_key, 4), v_secret, v_model, true
    );
  else
    if v_owner <> v_uid then
      raise exception 'CREDENTIAL_OWNED_BY_OTHER';
    end if;

    perform vault.update_secret(v_secret, v_key, v_name, 'MindLoom BYOK');

    update public.user_ai_credentials
    set key_label = v_label,
        masked_hint = '****' || pg_catalog.right(v_key, 4),
        model = v_model,
        is_active = true
    where workspace_id = v_workspace
      and provider = v_provider
      and created_by = v_uid;
  end if;
end;
$$;

revoke execute on function private.write_user_ai_credential(text, text, text, text)
  from public, anon;
grant execute on function private.write_user_ai_credential(text, text, text, text)
  to authenticated;

-- 2b. Silme yalnızca çalışma alanı sahibi tarafından (workspace_id, provider)
--     üzerinden yapılabilir; editörler sahibin anahtarını silemez.
create or replace function private.delete_user_ai_credential(p_provider text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_provider text := lower(btrim(coalesce(p_provider, '')));
  v_workspace uuid;
  v_secret uuid;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select w.id into v_workspace
  from public.workspaces w
  where w.owner_id = v_uid
  limit 1;

  if v_workspace is null then
    select wm.workspace_id into v_workspace
    from public.workspace_members wm
    where wm.user_id = v_uid and wm.role = 'owner'
    limit 1;
  end if;

  if v_workspace is null then
    return;
  end if;

  select c.vault_secret_id into v_secret
  from public.user_ai_credentials c
  where c.workspace_id = v_workspace and c.provider = v_provider
  limit 1;

  delete from public.user_ai_credentials
  where workspace_id = v_workspace and provider = v_provider;

  if v_secret is not null then
    delete from vault.secrets where id = v_secret;
  end if;
end;
$$;

revoke execute on function private.delete_user_ai_credential(text) from public, anon;
grant execute on function private.delete_user_ai_credential(text) to authenticated;

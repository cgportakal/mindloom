-- ============================================================================
-- Migration: 20261214000500_byok_credentials.sql
-- Açıklama : FR-AI-01 dilim 2b — Kullanıcı kendi API anahtarını (BYOK) ekler.
--            Anahtar yalnızca Supabase Vault içinde şifreli saklanır; tabloda
--            yalnızca maskeli ipucu ve Vault referansı tutulur. Okuma yalnızca
--            service_role ile (worker) yapılabilir; istemciye asla sızmaz.
-- ============================================================================

alter table public.user_ai_credentials
  add column model text;

-- Kullanıcı anahtarını yazar/günceller. Vault gizli anahtarı yalnızca burada
-- oluşturulur; düz metin tabloya yazılmaz.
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

  select c.vault_secret_id into v_secret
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
    perform vault.update_secret(v_secret, v_key, v_name, 'MindLoom BYOK');

    update public.user_ai_credentials
    set key_label = v_label,
        masked_hint = '****' || pg_catalog.right(v_key, 4),
        model = v_model,
        is_active = true,
        created_by = v_uid
    where workspace_id = v_workspace and provider = v_provider;
  end if;
end;
$$;

revoke execute on function private.write_user_ai_credential(text, text, text, text) from public, anon;
grant execute on function private.write_user_ai_credential(text, text, text, text) to authenticated;

-- Kullanıcı anahtarını siler (Vault kaydı da temizlenir).
create or replace function private.delete_user_ai_credential(p_provider text)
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
    raise exception 'UNAUTHENTICATED';
  end if;

  select c.vault_secret_id into v_secret
  from public.user_ai_credentials c
  where c.created_by = v_uid and c.provider = v_provider
  limit 1;

  delete from public.user_ai_credentials
  where created_by = v_uid and provider = v_provider;

  if v_secret is not null then
    delete from vault.secrets where id = v_secret;
  end if;
end;
$$;

revoke execute on function private.delete_user_ai_credential(text) from public, anon;
grant execute on function private.delete_user_ai_credential(text) to authenticated;

-- Worker için çözülmüş anahtar. Yalnızca service_role çağırabilir; bir kullanıcı
-- oturumu varsa yalnızca kendi anahtarını okuyabilir.
create or replace function private.read_user_ai_credential(
  p_user_id uuid,
  p_provider text
)
returns table (api_key text, model text)
language sql
stable
security definer
set search_path = ''
as $$
  select ds.decrypted_secret, c.model
  from public.user_ai_credentials c
  join vault.decrypted_secrets ds on ds.id = c.vault_secret_id
  where c.created_by = p_user_id
    and c.provider = lower(btrim(p_provider))
    and c.is_active
    and ((select auth.uid()) is null or (select auth.uid()) = p_user_id)
  limit 1;
$$;

revoke execute on function private.read_user_ai_credential(uuid, text) from public, anon, authenticated;
grant execute on function private.read_user_ai_credential(uuid, text) to service_role;

-- PostgREST köprüleri (istemci kendi anahtarını yazar; worker okur).
create or replace function public.save_ai_credential(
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
  select private.write_user_ai_credential($1, $2, $3, $4);
$$;

create or replace function public.delete_ai_credential(p_provider text)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.delete_user_ai_credential($1);
$$;

create or replace function public.read_user_ai_credential(
  p_user_id uuid,
  p_provider text
)
returns table (api_key text, model text)
language sql
security invoker
set search_path = ''
as $$
  select * from private.read_user_ai_credential($1, $2);
$$;

revoke execute on function public.save_ai_credential(text, text, text, text) from public, anon;
revoke execute on function public.delete_ai_credential(text) from public, anon;
revoke execute on function public.read_user_ai_credential(uuid, text) from public, anon, authenticated;
grant execute on function public.save_ai_credential(text, text, text, text) to authenticated;
grant execute on function public.delete_ai_credential(text) to authenticated;
grant execute on function public.read_user_ai_credential(uuid, text) to service_role;

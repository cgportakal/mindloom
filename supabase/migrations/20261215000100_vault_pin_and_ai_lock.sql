-- ============================================================================
-- Migration: 20261215000100_vault_pin_and_ai_lock.sql
-- Açıklama : FR-SEC-02 Gizli Kasa PIN doğrulaması ve FR-SEC-03 ile uyumlu
--            otomatik YZ kapatma kilidi.
--            - `profiles.vault_pin_hash` zaten mevcut; başarısız deneme sayacı
--              ve geçici kilit sütunları eklenir.
--            - PIN özeti ve sayaç sütunları istemciye kapatılır (kolon yetkisi).
--            - PIN belirleme/doğrulama `private` şemasında SECURITY DEFINER
--              fonksiyonlarla yapılır; PostgREST köprüleri security invoker.
--            - `is_vault = true` olan her düğümde `allow_ai_processing = false`
--              veritabanı tetikleyicisiyle zorunlu kılınır.
-- ============================================================================

-- 1. pgcrypto (bcrypt) — Supabase imajında `extensions` şemasında hazır gelir.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- 2. Profil üzerinde Vault PIN durumu (hash mevcut sütunda tutulur).
alter table public.profiles
  add column if not exists vault_pin_failed_attempts integer not null default 0
    check (vault_pin_failed_attempts >= 0),
  add column if not exists vault_pin_locked_until timestamptz;

-- 3. Gizli alanları istemciye kapat: authenticated yalnızca güvenli kolonlara
--    erişebilir. `vault_pin_hash` ve deneme/kilit sütunları Data API'de asla
--    okunamaz/yazılamaz; PIN işlemleri yalnızca RPC köprüleriyle yapılır.
revoke select, insert, update, delete on public.profiles from public, anon;
revoke select, insert, update, delete on public.profiles from authenticated;

grant select (
  id,
  display_name,
  avatar_url,
  preferred_locale,
  preferred_currency,
  timezone,
  weekly_digest_enabled,
  weekly_digest_day,
  created_at,
  updated_at
) on public.profiles to authenticated;

grant insert (
  id,
  display_name,
  avatar_url,
  preferred_locale,
  preferred_currency,
  timezone,
  weekly_digest_enabled,
  weekly_digest_day
) on public.profiles to authenticated;

grant update (
  display_name,
  avatar_url,
  preferred_locale,
  preferred_currency,
  timezone,
  weekly_digest_enabled,
  weekly_digest_day
) on public.profiles to authenticated;

-- 4. PIN belirleme/değiştirme (mevcut PIN varsa doğrulanır).
create or replace function private.set_vault_pin(
  p_pin text,
  p_current_pin text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_pin text := btrim(coalesce(p_pin, ''));
  v_current text := btrim(coalesce(p_current_pin, ''));
  v_existing_hash text;
  v_locked_until timestamptz;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if v_pin !~ '^[0-9]{4,6}$' then
    raise exception 'INVALID_VAULT_PIN_FORMAT';
  end if;

  select p.vault_pin_hash, p.vault_pin_locked_until
    into v_existing_hash, v_locked_until
  from public.profiles p
  where p.id = v_uid
  for update;

  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  if v_existing_hash is not null then
    if v_locked_until is not null and v_locked_until > pg_catalog.now() then
      raise exception 'VAULT_PIN_LOCKED';
    end if;

    if v_current = '' or extensions.crypt(v_current, v_existing_hash) <> v_existing_hash then
      raise exception 'INVALID_CURRENT_PIN';
    end if;
  end if;

  update public.profiles
  set vault_pin_hash = extensions.crypt(v_pin, extensions.gen_salt('bf', 10)),
      vault_pin_failed_attempts = 0,
      vault_pin_locked_until = null
  where id = v_uid;
end;
$$;

revoke execute on function private.set_vault_pin(text, text) from public, anon;
grant execute on function private.set_vault_pin(text, text) to authenticated;

-- 5. PIN doğrulama: 5 hatalı denemeden sonra 5 dakika kilitler.
create or replace function private.verify_vault_pin(p_pin text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_pin text := btrim(coalesce(p_pin, ''));
  v_hash text;
  v_failures integer;
  v_locked_until timestamptz;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  select p.vault_pin_hash, p.vault_pin_failed_attempts, p.vault_pin_locked_until
    into v_hash, v_failures, v_locked_until
  from public.profiles p
  where p.id = v_uid
  for update;

  if not found or v_hash is null then
    return false;
  end if;

  if v_locked_until is not null and v_locked_until > pg_catalog.now() then
    return false;
  end if;

  if v_pin ~ '^[0-9]{4,6}$' and extensions.crypt(v_pin, v_hash) = v_hash then
    update public.profiles
    set vault_pin_failed_attempts = 0,
        vault_pin_locked_until = null
    where id = v_uid;
    return true;
  end if;

  v_failures := coalesce(v_failures, 0) + 1;

  if v_failures >= 5 then
    update public.profiles
    set vault_pin_failed_attempts = 0,
        vault_pin_locked_until = pg_catalog.now() + interval '5 minutes'
    where id = v_uid;
  else
    update public.profiles
    set vault_pin_failed_attempts = v_failures,
        vault_pin_locked_until = null
    where id = v_uid;
  end if;

  return false;
end;
$$;

revoke execute on function private.verify_vault_pin(text) from public, anon;
grant execute on function private.verify_vault_pin(text) to authenticated;

-- 6. PIN durumu (hash/deneme bilgisi dönmez, yalnızca boolean).
create or replace function private.has_vault_pin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.vault_pin_hash is not null
  );
$$;

revoke execute on function private.has_vault_pin() from public, anon;
grant execute on function private.has_vault_pin() to authenticated;

-- 7. PostgREST köprüleri (security invoker; mantık private şemada).
create or replace function public.set_vault_pin(
  p_pin text,
  p_current_pin text default null
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.set_vault_pin($1, $2);
$$;

create or replace function public.verify_vault_pin(p_pin text)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.verify_vault_pin($1);
$$;

create or replace function public.has_vault_pin()
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.has_vault_pin();
$$;

revoke execute on function public.set_vault_pin(text, text) from public, anon;
revoke execute on function public.verify_vault_pin(text) from public, anon;
revoke execute on function public.has_vault_pin() from public, anon;
grant execute on function public.set_vault_pin(text, text) to authenticated;
grant execute on function public.verify_vault_pin(text) to authenticated;
grant execute on function public.has_vault_pin() to authenticated;

-- 8. FR-SEC-03: Vault düğümü her zaman YZ işlemesine kapalıdır.
create or replace function private.enforce_vault_ai_opt_out()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_vault then
    new.allow_ai_processing := false;
  end if;
  return new;
end;
$$;

revoke execute on function private.enforce_vault_ai_opt_out() from public, anon;
grant execute on function private.enforce_vault_ai_opt_out() to authenticated, service_role;

drop trigger if exists before_mind_nodes_enforce_vault_ai on public.mind_nodes;
create trigger before_mind_nodes_enforce_vault_ai
  before insert or update on public.mind_nodes
  for each row execute function private.enforce_vault_ai_opt_out();

update public.mind_nodes
set allow_ai_processing = false
where is_vault = true
  and allow_ai_processing = true;

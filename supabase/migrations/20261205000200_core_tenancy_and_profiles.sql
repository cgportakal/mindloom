-- ============================================================================
-- Migration: 20261205000200_core_tenancy_and_profiles.sql
-- Açıklama : Çok kiracılı (Multi-Tenant SaaS) çalışma alanları, kullanıcı
--            profilleri, dil/para birimi ayarları, BYOK API anahtar referansları
--            ve Telegram/WhatsApp bot eşleştirme tabloları.
-- ============================================================================

-- 1. Kullanıcı Profilleri (auth.users ile 1-1 ilişkili)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  preferred_locale text not null default 'tr' check (preferred_locale in ('tr', 'en')),
  preferred_currency text not null default 'TRY' check (char_length(preferred_currency) = 3),
  timezone text not null default 'Europe/Istanbul',
  vault_pin_hash text, -- Gizli Kasa için opsiyonel ikincil PIN özeti (Argon2/bcrypt)
  weekly_digest_enabled boolean not null default true,
  weekly_digest_day smallint not null default 0 check (weekly_digest_day between 0 and 6),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function private.tg_set_updated_at();

-- 2. Çalışma Alanları (Workspaces — Kişisel İkinci Beyin veya Ortak Proje Alanı)
create table public.workspaces (
  id uuid primary key default public.uuid_generate_v7(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  name text not null check (char_length(trim(name)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  plan_tier text not null default 'personal_pro' check (plan_tier in ('free_byok', 'personal_pro', 'team_studio')),
  default_locale text not null default 'tr' check (default_locale in ('tr', 'en')),
  default_currency text not null default 'TRY' check (char_length(default_currency) = 3),
  default_ai_enabled boolean not null default true,
  monthly_ai_credit_limit_usd numeric(10, 4) not null default 15.0000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_workspaces_updated_at
  before update on public.workspaces
  for each row execute function private.tg_set_updated_at();

-- 3. Çalışma Alanı Üyelikleri (Multi-Tenant Yetkilendirme Çekirdeği)
create table public.workspace_members (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'admin', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

-- 4. BYOK (Kullanıcının Kendi YZ API Anahtarları — Yalnızca Vault Secret ID Referansı Tutulur)
create table public.user_ai_credentials (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('openrouter', 'openai', 'gemini', 'anthropic', 'deepgram', 'tavily')),
  key_label text not null,
  masked_hint text not null, -- Örn: "sk-or-...9f2a" (Arayüzde göstermek için, gerçek anahtar ASLA burada tutulmaz)
  vault_secret_id uuid not null, -- Supabase Vault (vault.secrets) içindeki şifreli kaydın ID'si
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, provider)
);

create trigger set_user_ai_credentials_updated_at
  before update on public.user_ai_credentials
  for each row execute function private.tg_set_updated_at();

-- 5. Harici Yakalama Kanalları (Telegram / WhatsApp Bot Eşleştirmeleri)
create table public.external_identities (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  channel text not null check (channel in ('telegram', 'whatsapp')),
  external_user_id text not null,
  external_username text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  unique (channel, external_user_id)
);

-- 6. Yeni Kayıt Olan Kullanıcı İçin Otomatik Profil ve Kişisel Çalışma Alanı Oluşturucu
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_slug text;
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'user'), '@', 1))
  );

  v_workspace_id := public.uuid_generate_v7();
  v_slug := 'ws-' || substr(replace(v_workspace_id::text, '-', ''), 1, 16);

  insert into public.workspaces (id, owner_id, name, slug)
  values (v_workspace_id, new.id, 'Zihin Dünyam', v_slug);

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace_id, new.id, 'owner');

  return new;
end;
$$;

revoke execute on function private.handle_new_auth_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

-- 7. Yüksek Performanslı RLS Yardımcı Fonksiyonları (`private` şemasında)
create or replace function private.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = (select auth.uid())
  );
$$;

create or replace function private.has_workspace_write_access(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = p_workspace_id
      and wm.user_id = (select auth.uid())
      and wm.role in ('owner', 'admin', 'editor')
  );
$$;

-- Dış rollerin (`public`, `anon`) güvenlik fonksiyonlarını çağırmasını kapat;
-- `authenticated` ve `service_role` RLS politikaları içinde çalıştırabilir (`private` şeması REST API'ye kapalıdır).
revoke execute on function private.is_workspace_member(uuid) from public, anon;
revoke execute on function private.has_workspace_write_access(uuid) from public, anon;
grant execute on function private.is_workspace_member(uuid) to authenticated, service_role;
grant execute on function private.has_workspace_write_access(uuid) to authenticated, service_role;

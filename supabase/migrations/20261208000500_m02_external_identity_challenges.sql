-- ============================================================================
-- Migration: 20261208000500_m02_external_identity_challenges.sql
-- Açıklama : M02 Adım 5 — Telegram/WhatsApp kimlik sahipliği için tek
--            kullanımlık linking challenge tablosu ve `is_verified` alanının
--            istemci yazışına kapatılması.
-- ============================================================================

-- 1. Harici kanal eşleştirme kaydına doğrulama zamanı ekle.
alter table public.external_identities
  add column verified_at timestamptz;

-- 2. Tek kullanımlık linking challenge kayıtları.
create table public.external_identity_link_challenges (
  id uuid primary key default public.uuid_generate_v7(),

  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,

  channel text not null check (channel in ('telegram', 'whatsapp')),
  external_user_id text not null,
  external_username text,

  -- Gerçek kod asla veritabanında tutulmaz; yalnızca Argon2id/bcrypt hash'i saklanır.
  challenge_code_hash text not null check (char_length(challenge_code_hash) > 0),

  expires_at timestamptz not null,
  attempt_count smallint not null default 0 check (attempt_count between 0 and 10),
  consumed_at timestamptz,

  created_at timestamptz not null default now(),

  -- Challenge yalnızca gerçek bir workspace üyeliği için oluşturulabilir.
  foreign key (workspace_id, user_id)
    references public.workspace_members (workspace_id, user_id)
    on delete cascade
);

-- Aynı workspace ve kanalda bir harici kimlik için tek aktif challenge olabilir.
create unique index external_identity_link_challenges_active_unique
  on public.external_identity_link_challenges (workspace_id, channel, external_user_id)
  where consumed_at is null;

create index external_identity_link_challenges_user_idx
  on public.external_identity_link_challenges (user_id, expires_at desc);

create index external_identity_link_challenges_workspace_idx
  on public.external_identity_link_challenges (workspace_id, created_at desc);

alter table public.external_identity_link_challenges enable row level security;

-- 3. Challenge kayıtları server-only yazılır; kullanıcı yalnızca kendi
--    challenge'ının hash içermeyen metadata'sını okuyabilir.
revoke all on public.external_identity_link_challenges from public, anon, authenticated;

grant select (
  id,
  workspace_id,
  user_id,
  channel,
  external_user_id,
  external_username,
  expires_at,
  attempt_count,
  consumed_at,
  created_at
) on public.external_identity_link_challenges to authenticated;

create policy "external_identity_challenges_select_own" on public.external_identity_link_challenges
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and (select private.is_workspace_member(workspace_id))
  );

-- 4. Harici kimlik kaydı artık istemciden doğrudan doğrulanamaz.
--    `is_verified` ve `verified_at` yalnızca server-side challenge iş akışı ile değişir.
revoke insert, update on public.external_identities from authenticated;

grant insert (
  workspace_id,
  user_id,
  channel,
  external_user_id,
  external_username
) on public.external_identities to authenticated;

drop policy if exists "external_identities_update_own" on public.external_identities;

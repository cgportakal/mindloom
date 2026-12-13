-- ============================================================================
-- Migration: 20261213000200_push_tokens.sql
-- Açıklama : Uzak push bildirimleri için kullanıcıya ait Expo push token'ları.
--            Token'lar yalnızca sahibine görünür; gönderim service_role ile
--            sunucu tarafında yapılır.
-- ============================================================================

create table public.push_tokens (
  id uuid primary key default public.uuid_generate_v7(),
  user_id uuid not null references auth.users(id) on delete cascade,

  expo_push_token text not null check (expo_push_token like 'ExponentPushToken[%]'),
  platform text not null default 'android' check (platform in ('android', 'ios')),
  device_name text,

  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (user_id, expo_push_token)
);

create index push_tokens_user_id_idx on public.push_tokens (user_id);

create trigger set_push_tokens_updated_at
  before update on public.push_tokens
  for each row execute function private.tg_set_updated_at();

alter table public.push_tokens enable row level security;

create policy "push_tokens_select_own" on public.push_tokens
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "push_tokens_insert_own" on public.push_tokens
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "push_tokens_update_own" on public.push_tokens
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "push_tokens_delete_own" on public.push_tokens
  for delete to authenticated
  using (user_id = (select auth.uid()));

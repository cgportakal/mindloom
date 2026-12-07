-- ============================================================================
-- Migration: 20261205000500_media_hub_projects_reminders.sql
-- Açıklama : Medya Kütüphanesi ve Uygulama İçi Okuma/Dinleme (`media_items`),
--            Altı Çizilen Metinler & Zaman Damgalı Fikir Çapaları (`media_highlights`),
--            Aktif Proje Görevleri (`project_tasks`), Akıllı Hatırlatıcılar (`reminders`)
--            ve Webhook Gelen Kutusu Kuyruğu (`capture_inbox_queue`).
-- ============================================================================

-- 1. Medya Öğeleri (Film, Dizi, Kitap, Makale Reader View, Podcast, Video, Müzik)
create table public.media_items (
  node_id uuid primary key references public.mind_nodes(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,

  media_subtype text not null
    check (media_subtype in ('movie', 'series', 'book', 'article', 'podcast', 'video', 'music')),
  consumption_status text not null default 'queued'
    check (consumption_status in ('queued', 'in_progress', 'completed', 'dropped')),

  -- Kaynak Bağlantı ve Harici Katalog Kimlikleri
  source_url text,
  external_catalog_source text check (external_catalog_source in ('tmdb', 'google_books', 'openlibrary', 'spotify', 'youtube', 'podcast_rss', 'web')),
  external_catalog_id text,

  -- Zengin Medya Kartı Bilgileri
  creator_or_author text, -- Yönetmen, Yazar, Kanal veya Podcast Üreticisi
  release_year smallint,
  cover_image_url text,
  external_rating numeric(4, 2),
  watch_or_listen_providers jsonb not null default '[]'::jsonb, -- Örn: Netflix, MUBI, Spotify embed URL

  -- Uygulama İçi Okuma (Reader View) & Sesli Dinleme (TTS / Audio Stream)
  reader_clean_markdown text, -- Reklamlardan arındırılmış tam makale metni
  tts_audio_storage_path text, -- Üretilmiş ve önbelleğe alınmış sesli okuma dosyası
  playable_stream_url text,    -- Doğrudan çalınabilir RSS MP3 veya gömülü oynatıcı URL'i

  -- Süre ve İlerleme Takibi ("15 dk boş vaktim var" Mod Asistanı için)
  estimated_duration_minutes integer check (estimated_duration_minutes is null or estimated_duration_minutes >= 0),
  progress_percent numeric(5, 2) not null default 0 check (progress_percent between 0 and 100),
  last_position_seconds integer not null default 0 check (last_position_seconds >= 0),
  personal_rating smallint check (personal_rating is null or (personal_rating between 1 and 10)),

  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_media_items_updated_at
  before update on public.media_items
  for each row execute function private.tg_set_updated_at();

-- 2. Makale Altı Çizilenler (Highlights) ve Podcast/Video Zaman Damgalı Fikir Çapaları
create table public.media_highlights (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  media_node_id uuid not null references public.media_items(node_id) on delete cascade,
  linked_idea_node_id uuid references public.mind_nodes(id) on delete set null, -- Bu saniyeden/cümleden doğan fikir!
  created_by uuid not null references auth.users(id) on delete cascade,

  highlight_kind text not null default 'text_quote'
    check (highlight_kind in ('text_quote', 'audio_video_timestamp')),
  quoted_text text,
  user_annotation text,
  timestamp_seconds integer check (timestamp_seconds is null or timestamp_seconds >= 0), -- Örn: 1122 (18:42)
  char_range_start integer,
  char_range_end integer,

  created_at timestamptz not null default now()
);

-- 3. Fikirden Dönüşen Somut Proje Görevleri (`stage = 'project'` Aşaması)
create table public.project_tasks (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  node_id uuid not null references public.mind_nodes(id) on delete cascade,
  branch_id uuid references public.node_branches(id) on delete set null,
  assigned_to uuid references auth.users(id) on delete set null,

  title text not null check (char_length(trim(title)) > 0),
  description_md text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'blocked', 'done')),
  priority smallint not null default 2 check (priority between 1 and 4),
  estimated_cost_amount numeric(12, 2),
  due_date date,
  sort_order integer not null default 0,

  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_project_tasks_updated_at
  before update on public.project_tasks
  for each row execute function private.tg_set_updated_at();

-- 4. Akıllı Hatırlatıcılar ve Yeniden Yüzeye Çıkarma (Smart Reminders & Snooze)
create table public.reminders (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  node_id uuid not null references public.mind_nodes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,

  reminder_kind text not null default 'explicit_schedule'
    check (reminder_kind in ('explicit_schedule', 'natural_language', 'weekly_serendipity')),
  natural_language_input text, -- Örn: "Cumartesi sabah 10'da bu konuyu detaylandır"
  remind_at timestamptz not null,
  channels text[] not null default array['mobile_push', 'web_push'],
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'snoozed', 'dismissed', 'completed')),
  snooze_count smallint not null default 0 check (snooze_count >= 0),
  context_prompt text, -- Bildirimde görünecek ilham verici kısa mesaj

  last_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_reminders_updated_at
  before update on public.reminders
  for each row execute function private.tg_set_updated_at();

-- 5. Harici Webhook Ham Yakalama Kuyruğu (Telegram, WhatsApp, Hızlı Paylaşım Tamponu)
create table public.capture_inbox_queue (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_channel text not null check (source_channel in ('telegram_bot', 'whatsapp_bot', 'share_sheet', 'email_forward')),
  external_message_id text,
  raw_payload jsonb not null,
  processing_status text not null default 'pending'
    check (processing_status in ('pending', 'processing', 'processed', 'failed')),
  resulting_node_id uuid references public.mind_nodes(id) on delete set null,
  error_detail text,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (source_channel, external_message_id)
);

-- 6. Boş Zaman & Mod Asistanı Görünümü (Zorunlu `security_invoker = true` ile RLS Korumalı!)
create or replace view public.v_free_time_candidates
with (security_invoker = true)
as
select
  mn.id as node_id,
  mn.workspace_id,
  mn.title,
  mn.summary,
  mn.tags,
  mi.media_subtype,
  mi.consumption_status,
  mi.estimated_duration_minutes,
  mi.progress_percent,
  mi.cover_image_url,
  mn.created_at
from public.mind_nodes mn
join public.media_items mi on mi.node_id = mn.id
where mn.stage <> 'archived'
  and mn.is_vault = false
  and mi.consumption_status in ('queued', 'in_progress');

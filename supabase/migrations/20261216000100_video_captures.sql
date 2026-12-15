-- ============================================================================
-- Migration: 20261216000100_video_captures.sql
-- Açıklama : F5f video yükleme + transkript akışı. Yeni `video-captures`
--            private bucket'ı, `video_capture` timeline türü, `attachments`
--            bucket izni ve storage politikaları eklenir. Ek yüklendiğinde
--            mevcut `media_processing` kuyruğu otomatik olarak iş üretir;
--            worker ffmpeg ile sesi ayırıp STT sağlayıcısına gönderir.
-- ============================================================================

-- 1. Video bucket'ı (50 MB, private, yalnızca video MIME türleri)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'video-captures',
  'video-captures',
  false,
  52428800,
  array[
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/x-m4v'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- 2. Ekler: video-captures bucket izni
alter table public.attachments
  drop constraint attachments_bucket_id_check;

alter table public.attachments
  add constraint attachments_bucket_id_check
  check (bucket_id in (
    'audio-notes',
    'visual-captures',
    'video-captures',
    'article-snapshots',
    'exports',
    'documents'
  ));

-- 3. Timeline türü: video_capture (mevcut türler korunarak)
alter table public.timeline_entries
  drop constraint timeline_entries_entry_type_check;

alter table public.timeline_entries
  add constraint timeline_entries_entry_type_check
  check (entry_type in (
    'text_note',
    'voice_memo',
    'image_capture',
    'video_capture',
    'web_clip',
    'ai_insight',
    'socratic_qa',
    'stage_change',
    'version_snapshot',
    'branch_fork',
    'branch_merge',
    'document_capture'
  ));

-- 4. Storage politikaları: video-captures capture path sözleşmesine dahil
drop policy if exists "mindloom_storage_select" on storage.objects;
drop policy if exists "mindloom_storage_insert" on storage.objects;
drop policy if exists "mindloom_storage_update" on storage.objects;
drop policy if exists "mindloom_storage_delete" on storage.objects;

create policy "mindloom_storage_select" on storage.objects
  for select to authenticated
  using (
    (
      bucket_id in (
        'audio-notes',
        'visual-captures',
        'video-captures',
        'article-snapshots',
        'documents'
      )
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
      bucket_id in (
        'audio-notes',
        'visual-captures',
        'video-captures',
        'article-snapshots',
        'documents'
      )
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
      bucket_id in (
        'audio-notes',
        'visual-captures',
        'video-captures',
        'article-snapshots',
        'documents'
      )
      and (select private.can_write_storage_capture(name))
    )
    or (
      bucket_id = 'exports'
      and (select private.can_write_storage_export(name))
    )
  )
  with check (
    (
      bucket_id in (
        'audio-notes',
        'visual-captures',
        'video-captures',
        'article-snapshots',
        'documents'
      )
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
      bucket_id in (
        'audio-notes',
        'visual-captures',
        'video-captures',
        'article-snapshots',
        'documents'
      )
      and (select private.can_write_storage_capture(name))
    )
    or (
      bucket_id = 'exports'
      and (select private.can_write_storage_export(name))
    )
  );

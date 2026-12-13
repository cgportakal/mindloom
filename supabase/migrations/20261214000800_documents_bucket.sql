-- ============================================================================
-- Migration: 20261214000800_documents_bucket.sql
-- Açıklama : PDF/DOCX/XLSX belge alımı. Yeni `documents` bucket'ı, ek meta
--            verisi, çıkarılan belge metni ve yeni analiz/işlem türleri.
-- ============================================================================

-- 1. Bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,
  26214400,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/msword',
    'application/vnd.ms-excel'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- 2. Ekler: bucket izni ve dosya meta verisi
alter table public.attachments
  drop constraint attachments_bucket_id_check;

alter table public.attachments
  add constraint attachments_bucket_id_check
  check (bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'exports', 'documents'));

alter table public.attachments
  add column original_file_name text,
  add column page_count integer;

-- 3. Belge metni (transkript/OCR ile aynı desen)
alter table public.timeline_entries
  add column extracted_text text;

-- 4. Yeni timeline türü
alter table public.timeline_entries
  drop constraint timeline_entries_entry_type_check;

alter table public.timeline_entries
  add constraint timeline_entries_entry_type_check
  check (entry_type in (
    'text_note',
    'voice_memo',
    'image_capture',
    'web_clip',
    'ai_insight',
    'socratic_qa',
    'stage_change',
    'version_snapshot',
    'branch_fork',
    'branch_merge',
    'document_capture'
  ));

-- 5. Maliyet defteri: belge çıkarımı
alter table public.ai_analyses
  drop constraint ai_analyses_analysis_type_check;

alter table public.ai_analyses
  add constraint ai_analyses_analysis_type_check
  check (analysis_type in (
    'tier1_enrichment',
    'location_market_research',
    'advisory_board_swot',
    'lean_canvas',
    'action_plan_mvp',
    'weekly_serendipity',
    'media_transcription',
    'media_ocr',
    'semantic_embedding',
    'document_extraction'
  ));

-- 6. Storage politikaları: documents da capture path sözleşmesine dahil
drop policy if exists "mindloom_storage_select" on storage.objects;
drop policy if exists "mindloom_storage_insert" on storage.objects;
drop policy if exists "mindloom_storage_update" on storage.objects;
drop policy if exists "mindloom_storage_delete" on storage.objects;

create policy "mindloom_storage_select" on storage.objects
  for select to authenticated
  using (
    (
      bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'documents')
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
      bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'documents')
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
      bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'documents')
      and (select private.can_write_storage_capture(name))
    )
    or (
      bucket_id = 'exports'
      and (select private.can_write_storage_export(name))
    )
  )
  with check (
    (
      bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'documents')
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
      bucket_id in ('audio-notes', 'visual-captures', 'article-snapshots', 'documents')
      and (select private.can_write_storage_capture(name))
    )
    or (
      bucket_id = 'exports'
      and (select private.can_write_storage_export(name))
    )
  );

import type { SupabaseClient } from '@supabase/supabase-js';

interface TimelineTextRow {
  id: string;
  transcript_text: string | null;
  ocr_text: string | null;
  extracted_text: string | null;
}

interface TimelineRevisionRow {
  timeline_entry_id: string;
  corrected_text: string;
}

/**
 * Revizyonu olan timeline kaydında orijinal metin yerine en son düzeltme
 * kullanılır. Revizyon yoksa transkript/OCR/belge metinleri birlikte alınır.
 */
export function resolveTimelineTexts(
  rows: TimelineTextRow[],
  revisions: TimelineRevisionRow[],
): Array<string | null> {
  const latestByEntry = new Map<string, string>();
  for (const revision of revisions) {
    const trimmed = revision.corrected_text.trim();
    if (trimmed && !latestByEntry.has(revision.timeline_entry_id)) {
      latestByEntry.set(revision.timeline_entry_id, trimmed);
    }
  }

  return rows.flatMap((row) => {
    const corrected = latestByEntry.get(row.id);
    if (corrected) {
      return [corrected];
    }
    return [row.transcript_text, row.ocr_text, row.extracted_text];
  });
}

/**
 * Düğüm metnini medya çıktılarıyla birleştirir. Ses/görsel/belge
 * yakalamalarında `current_content_md` boş olabilir; transkript/OCR/belge
 * metni hem YZ zenginleştirmesine hem embedding'e girdi olur.
 */
export function combineNodeText(
  contentMd: string,
  mediaTexts: Array<string | null | undefined>,
): string {
  const parts: string[] = [];
  const seen = new Set<string>();

  const push = (value: string | null | undefined) => {
    const trimmed = (value ?? '').trim();
    if (!trimmed || seen.has(trimmed)) {
      return;
    }
    seen.add(trimmed);
    parts.push(trimmed);
  };

  push(contentMd);
  for (const text of mediaTexts) {
    push(text);
  }

  return parts.join('\n\n');
}

export async function loadNodeMediaText(
  admin: SupabaseClient,
  nodeId: string,
): Promise<string> {
  const [timelineResult, revisionResult] = await Promise.all([
    admin
      .from('timeline_entries')
      .select('id, transcript_text, ocr_text, extracted_text')
      .eq('node_id', nodeId)
      .order('created_at', { ascending: false })
      .limit(10),
    admin
      .from('timeline_entry_revisions')
      .select('timeline_entry_id, corrected_text, created_at')
      .eq('node_id', nodeId)
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  if (timelineResult.error || !Array.isArray(timelineResult.data)) {
    return '';
  }

  const revisions = revisionResult.error
    ? []
    : ((revisionResult.data ?? []) as TimelineRevisionRow[]);

  return combineNodeText(
    '',
    resolveTimelineTexts(timelineResult.data as TimelineTextRow[], revisions),
  );
}

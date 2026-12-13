import type { SupabaseClient } from '@supabase/supabase-js';

interface TimelineTextRow {
  transcript_text: string | null;
  ocr_text: string | null;
  extracted_text: string | null;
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
  const { data, error } = await admin
    .from('timeline_entries')
    .select('transcript_text, ocr_text, extracted_text')
    .eq('node_id', nodeId)
    .order('created_at', { ascending: false })
    .limit(10);

  if (error || !Array.isArray(data)) {
    return '';
  }

  return combineNodeText(
    '',
    (data as TimelineTextRow[]).flatMap((row) => [
      row.transcript_text,
      row.ocr_text,
      row.extracted_text,
    ]),
  );
}

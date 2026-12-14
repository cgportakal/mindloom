import { describe, expect, it } from 'vitest';
import type { DocumentSynthesisResult } from '@mindloom/ai';
import { getMessages } from '@mindloom/shared';
import {
  buildSynthesisAnalysisRow,
  buildSynthesisSourceEntries,
  formatSynthesisTimelineText,
  parseSynthesisAnalysisRow,
  type SynthesisTimelineRevisionRow,
  type SynthesisTimelineRow,
} from './synthesis';

const messages = getMessages('tr');
const headCreatedAt = '2026-12-14T20:00:00.000Z';

function row(overrides: Partial<SynthesisTimelineRow> & { id: string; created_at: string }): SynthesisTimelineRow {
  return {
    entry_type: 'text_note',
    body_md: '',
    transcript_text: null,
    ocr_text: null,
    extracted_text: null,
    structured_payload: null,
    ...overrides,
  };
}

describe('buildSynthesisSourceEntries', () => {
  it('includes only meaningful entries added after the head version', () => {
    const entries = buildSynthesisSourceEntries(
      [
        row({
          id: 'old-note',
          created_at: '2026-12-14T19:00:00.000Z',
          body_md: 'Eski not',
        }),
        row({
          id: 'new-note',
          created_at: '2026-12-14T21:00:00.000Z',
          body_md: 'Yeni saha gözlemi: bütçe 900.000 TL.',
        }),
        row({
          id: 'version-event',
          entry_type: 'version_snapshot',
          created_at: '2026-12-14T21:30:00.000Z',
        }),
      ],
      [],
      headCreatedAt,
      messages,
    );

    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      id: 'new-note',
      label: messages.entryTextNote,
    });
    expect(entries[0]?.text).toContain('900.000 TL');
  });

  it('uses the latest corrected transcript and includes revised old entries', () => {
    const revisions: SynthesisTimelineRevisionRow[] = [
      {
        timeline_entry_id: 'voice-old',
        corrected_text: 'Eski transkript düzeltmesi',
        created_at: '2026-12-14T19:30:00.000Z',
      },
      {
        timeline_entry_id: 'voice-old',
        corrected_text: 'Yeni düzeltilmiş transkript',
        created_at: '2026-12-14T21:10:00.000Z',
      },
      {
        timeline_entry_id: 'voice-new',
        corrected_text: 'İkinci kaydın düzeltmesi',
        created_at: '2026-12-14T21:20:00.000Z',
      },
    ];

    const entries = buildSynthesisSourceEntries(
      [
        row({
          id: 'voice-old',
          entry_type: 'voice_memo',
          created_at: '2026-12-14T18:00:00.000Z',
          transcript_text: 'Ham eski transkript',
        }),
        row({
          id: 'voice-new',
          entry_type: 'voice_memo',
          created_at: '2026-12-14T21:00:00.000Z',
          transcript_text: 'Ham yeni transkript',
          ocr_text: null,
        }),
      ],
      revisions,
      headCreatedAt,
      messages,
    );

    expect(entries).toHaveLength(2);
    expect(entries[0]?.text).toBe('Yeni düzeltilmiş transkript');
    expect(entries[1]?.text).toBe('İkinci kaydın düzeltmesi');
  });

  it('includes socratic questions together with their answers', () => {
    const entries = buildSynthesisSourceEntries(
      [
        row({
          id: 'socratic-1',
          entry_type: 'socratic_qa',
          body_md: 'Genç profesyoneller',
          structured_payload: { question: 'Hedef müşterin kim?' },
          created_at: '2026-12-14T21:00:00.000Z',
        }),
      ],
      [],
      headCreatedAt,
      messages,
    );

    expect(entries).toHaveLength(1);
    expect(entries[0]?.text).toContain('Soru: Hedef müşterin kim?');
    expect(entries[0]?.text).toContain('Genç profesyoneller');
  });

  it('returns an empty list for invalid head timestamps or only system events', () => {
    expect(
      buildSynthesisSourceEntries(
        [row({ id: 'new-note', created_at: '2026-12-14T21:00:00.000Z', body_md: 'not' })],
        [],
        'not-a-date',
        messages,
      ),
    ).toEqual([]);

    expect(
      buildSynthesisSourceEntries(
        [
          row({
            id: 'stage',
            entry_type: 'stage_change',
            created_at: '2026-12-14T21:00:00.000Z',
            body_md: 'seed -> sprout',
          }),
        ],
        [],
        headCreatedAt,
        messages,
      ),
    ).toEqual([]);
  });
});

describe('formatSynthesisTimelineText', () => {
  it('formats labeled entries for the synthesis prompt', () => {
    const text = formatSynthesisTimelineText([
      { id: 'a', label: 'Not', text: 'İlk not' },
      { id: 'b', label: 'Sesli not', text: 'İkinci not' },
    ]);

    expect(text).toContain('### 1. Not');
    expect(text).toContain('İlk not');
    expect(text).toContain('### 2. Sesli not');
    expect(text).toContain('İkinci not');
  });
});

describe('buildSynthesisAnalysisRow', () => {
  it('builds a document_synthesis ledger row with source version metadata', () => {
    const result: DocumentSynthesisResult = {
      synthesis: {
        synthesizedContent: '# Yeni doküman',
        changeSummary: 'Saha gözlemi ana dokümana işlendi.',
      },
      provider: 'google',
      model: 'google/gemini-2.5-flash',
      usage: { promptTokens: 700, completionTokens: 250 },
      estimatedCostUsd: 0.000835,
      billingSource: 'platform_credit',
    };

    const row = buildSynthesisAnalysisRow({
      workspaceId: 'ws-1',
      nodeId: 'node-1',
      branchId: 'branch-1',
      userId: 'user-1',
      result,
      sourceVersionId: 'version-2',
      sourceVersionNumber: 2,
      sourceEntryCount: 3,
      at: '2026-12-14T21:00:00.000Z',
    });

    expect(row).toMatchObject({
      analysis_type: 'document_synthesis',
      status: 'completed',
      provider_model: 'google/gemini-2.5-flash',
      billing_source: 'platform_credit',
      prompt_tokens: 700,
      completion_tokens: 250,
      estimated_cost_usd: 0.000835,
      result_markdown: 'Saha gözlemi ana dokümana işlendi.',
      completed_at: '2026-12-14T21:00:00.000Z',
    });
    expect(row.result_structured).toEqual({
      synthesizedContent: '# Yeni doküman',
      changeSummary: 'Saha gözlemi ana dokümana işlendi.',
      sourceVersionId: 'version-2',
      sourceVersionNumber: 2,
      sourceEntryCount: 3,
    });
  });
});

describe('parseSynthesisAnalysisRow', () => {
  it('parses a valid stored synthesis ledger row', () => {
    const parsed = parseSynthesisAnalysisRow({
      id: 'analysis-1',
      result_structured: {
        synthesizedContent: '# Güncel doküman',
        changeSummary: 'Yeni not eklendi.',
        sourceVersionId: 'version-2',
        sourceVersionNumber: 2,
        sourceEntryCount: 1,
      },
    });

    expect(parsed).toEqual({
      id: 'analysis-1',
      synthesis: {
        synthesizedContent: '# Güncel doküman',
        changeSummary: 'Yeni not eklendi.',
      },
      sourceVersionId: 'version-2',
      sourceVersionNumber: 2,
      sourceEntryCount: 1,
    });
  });

  it('rejects malformed rows and missing source version', () => {
    expect(parseSynthesisAnalysisRow(null)).toBeNull();
    expect(
      parseSynthesisAnalysisRow({
        id: 'analysis-2',
        result_structured: { synthesizedContent: '', changeSummary: 'x' },
      }),
    ).toBeNull();
    expect(
      parseSynthesisAnalysisRow({
        id: 'analysis-3',
        result_structured: { synthesizedContent: '# x', changeSummary: 'y' },
      }),
    ).toBeNull();
  });
});

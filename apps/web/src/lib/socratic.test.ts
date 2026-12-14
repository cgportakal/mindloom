import { describe, expect, it } from 'vitest';
import type { SocraticCoachResult } from '@mindloom/ai';
import {
  appendSocraticAnswerToDocument,
  buildAssistantMessage,
  buildSocraticAnalysisRow,
  buildSocraticHistory,
  buildSocraticPending,
  buildTimelineCoachText,
  buildUserMessage,
  parseStoredSocraticSession,
  toSocraticSessionView,
  validateSocraticAnswer,
  type StoredAssistantMessage,
} from './socratic';

const assistantMessage: StoredAssistantMessage = {
  role: 'assistant',
  content: 'Hedef müşterin kim?',
  dimension: 'audience',
  suggestions: ['Genç profesyoneller', 'Yerel sakinler', 'Küçük işletmeler'],
  missingDimensions: ['audience', 'capital'],
  completenessScore: 25,
  at: '2026-12-14T20:00:00.000Z',
};

describe('parseStoredSocraticSession', () => {
  it('parses a stored active session row', () => {
    const parsed = parseStoredSocraticSession({
      id: 'session-1',
      messages: [assistantMessage],
      unanswered_questions: [
        {
          question: 'Hedef müşterin kim?',
          dimension: 'audience',
          suggestions: ['A', 'B', 'C'],
        },
      ],
      completeness_score: 25,
      updated_at: '2026-12-14T20:00:00.000Z',
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.pending?.dimension).toBe('audience');
    expect(parsed?.missingDimensions).toEqual(['audience', 'capital']);
    expect(toSocraticSessionView(parsed!).status).toBe('active');
  });

  it('returns null for malformed rows and tolerates malformed messages', () => {
    expect(parseStoredSocraticSession(null)).toBeNull();
    expect(parseStoredSocraticSession({ id: 'x' })).toBeNull();

    const parsed = parseStoredSocraticSession({
      id: 'session-2',
      messages: [
        { role: 'assistant', content: 'Soru?', at: '2026-12-14T20:00:00.000Z', dimension: 'bad' },
        { role: 'tool', content: 'x', at: '2026-12-14T20:00:00.000Z' },
      ],
      unanswered_questions: [],
      completeness_score: 100,
      updated_at: '2026-12-14T20:00:00.000Z',
    });

    expect(parsed?.messages).toHaveLength(1);
    expect(parsed?.pending).toBeNull();
    expect(toSocraticSessionView(parsed!).status).toBe('complete');
  });

  it('supports bilingual sessions with Turkish characters', () => {
    const parsed = parseStoredSocraticSession({
      id: 'session-3',
      messages: [
        {
          role: 'user',
          content: 'İlk 100 müşteriyi mahalledeki kafelerden kazanacağım.',
          at: '2026-12-14T20:01:00.000Z',
          timelineEntryId: 'entry-1',
        },
      ],
      unanswered_questions: [],
      completeness_score: 100,
      updated_at: '2026-12-14T20:01:00.000Z',
    });

    expect(parsed?.messages[0]).toMatchObject({
      role: 'user',
      content: 'İlk 100 müşteriyi mahalledeki kafelerden kazanacağım.',
    });
  });
});

describe('buildSocraticHistory', () => {
  it('pairs assistant questions with the following user answers', () => {
    const history = buildSocraticHistory([
      assistantMessage,
      buildUserMessage('Genç profesyoneller', '2026-12-14T20:01:00.000Z', 'entry-1'),
      {
        ...assistantMessage,
        content: 'Sermaye nedir?',
        dimension: 'capital',
      },
      buildUserMessage('500.000 TL', '2026-12-14T20:02:00.000Z', 'entry-2'),
    ]);

    expect(history).toEqual([
      { question: 'Hedef müşterin kim?', answer: 'Genç profesyoneller' },
      { question: 'Sermaye nedir?', answer: '500.000 TL' },
    ]);
  });

  it('ignores an unanswered trailing question', () => {
    const history = buildSocraticHistory([assistantMessage]);
    expect(history).toEqual([]);
  });
});

describe('buildSocraticPending and buildAssistantMessage', () => {
  it('keeps one pending question with three suggestions', () => {
    const pending = buildSocraticPending({
      completenessScore: 25,
      missingDimensions: ['audience', 'capital'],
      focusDimension: 'audience',
      nextQuestion: 'Hedef müşterin kim?',
      suggestions: ['A', 'B', 'C'],
      isComplete: false,
    });

    expect(pending).toHaveLength(1);
    expect(pending[0]?.suggestions).toHaveLength(3);
  });

  it('clears pending state for a completed coach result', () => {
    const pending = buildSocraticPending({
      completenessScore: 100,
      missingDimensions: [],
      focusDimension: null,
      nextQuestion: null,
      suggestions: [],
      isComplete: true,
    });
    expect(pending).toEqual([]);
  });

  it('builds assistant messages with coach metadata', () => {
    const message = buildAssistantMessage(
      {
        completenessScore: 25,
        missingDimensions: ['audience'],
        focusDimension: 'audience',
        nextQuestion: 'Hedef müşterin kim?',
        suggestions: ['A', 'B', 'C'],
        isComplete: false,
      },
      '2026-12-14T20:00:00.000Z',
    );

    expect(message).toMatchObject({
      role: 'assistant',
      content: 'Hedef müşterin kim?',
      dimension: 'audience',
      completenessScore: 25,
    });
  });
});

describe('appendSocraticAnswerToDocument', () => {
  it('appends a formatted 5N1K section under existing content', () => {
    const result = appendSocraticAnswerToDocument('Mevcut doküman.', {
      heading: '5N1K — Hedef kitle',
      questionLabel: 'Soru',
      answerLabel: 'Yanıt',
      question: 'Hedef müşterin kim?',
      answer: 'Genç profesyoneller',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.content).toContain('Mevcut doküman.');
      expect(result.content).toContain('## 5N1K — Hedef kitle');
      expect(result.content).toContain('**Soru:** Hedef müşterin kim?');
      expect(result.content).toContain('**Yanıt:** Genç profesyoneller');
    }
  });

  it('creates the section from an empty document', () => {
    const result = appendSocraticAnswerToDocument('   ', {
      heading: '5N1K — Gelir modeli',
      questionLabel: 'Question',
      answerLabel: 'Answer',
      question: 'Revenue model?',
      answer: 'Subscription',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.content.startsWith('## 5N1K')).toBe(true);
    }
  });

  it('rejects documents that exceed the maximum length', () => {
    const result = appendSocraticAnswerToDocument('a'.repeat(50_000), {
      heading: '5N1K — Gelir modeli',
      questionLabel: 'Soru',
      answerLabel: 'Yanıt',
      question: 'Gelir?',
      answer: 'Abonelik',
    });

    expect(result).toEqual({ ok: false, code: 'CONTENT_TOO_LONG' });
  });
});

describe('validateSocraticAnswer', () => {
  it('trims valid answers and reports empty or over-long input', () => {
    expect(validateSocraticAnswer('  Cevap  ')).toEqual({ ok: true, text: 'Cevap' });
    expect(validateSocraticAnswer('   ')).toEqual({ ok: false, code: 'EMPTY_ANSWER' });
    expect(validateSocraticAnswer(42)).toEqual({ ok: false, code: 'EMPTY_ANSWER' });
    expect(validateSocraticAnswer('a'.repeat(5_001))).toEqual({
      ok: false,
      code: 'ANSWER_TOO_LONG',
    });
  });
});

describe('buildTimelineCoachText', () => {
  it('combines notes with corrected media texts', () => {
    const text = buildTimelineCoachText(
      [
        {
          id: 'entry-1',
          body_md: 'Kısa not',
          transcript_text: 'Orijinal transkript',
          ocr_text: null,
          extracted_text: null,
        },
        {
          id: 'entry-2',
          body_md: '',
          transcript_text: null,
          ocr_text: 'Ham OCR',
          extracted_text: null,
        },
      ],
      [{ timeline_entry_id: 'entry-1', corrected_text: 'Düzeltilmiş transkript' }],
    );

    expect(text).toContain('Kısa not');
    expect(text).toContain('Düzeltilmiş transkript');
    expect(text).toContain('Ham OCR');
  });
});

describe('buildSocraticAnalysisRow', () => {
  it('builds a socratic_coach ledger row with cost metadata', () => {
    const result: SocraticCoachResult = {
      coach: {
        completenessScore: 25,
        missingDimensions: ['audience'],
        focusDimension: 'audience',
        nextQuestion: 'Hedef müşterin kim?',
        suggestions: ['A', 'B', 'C'],
        isComplete: false,
      },
      provider: 'google',
      model: 'google/gemini-2.5-flash',
      usage: { promptTokens: 400, completionTokens: 120 },
      estimatedCostUsd: 0.00042,
      billingSource: 'platform_credit',
    };

    const row = buildSocraticAnalysisRow({
      workspaceId: 'ws-1',
      nodeId: 'node-1',
      branchId: 'branch-1',
      userId: 'user-1',
      result,
      sessionId: 'session-1',
      at: '2026-12-14T20:00:00.000Z',
    });

    expect(row).toMatchObject({
      analysis_type: 'socratic_coach',
      status: 'completed',
      provider_model: 'google/gemini-2.5-flash',
      billing_source: 'platform_credit',
      prompt_tokens: 400,
      completion_tokens: 120,
      estimated_cost_usd: 0.00042,
      result_markdown: 'Hedef müşterin kim?',
      completed_at: '2026-12-14T20:00:00.000Z',
    });
    expect(row.result_structured).toMatchObject({
      session_id: 'session-1',
      focusDimension: 'audience',
    });
  });
});

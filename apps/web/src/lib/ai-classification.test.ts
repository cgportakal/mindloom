import { describe, expect, it } from 'vitest';
import { buildClassificationPatch } from './ai-classification';

const enrichment = {
  title: 'Kadıköy kafe fikri',
  summary: 'Kadıköy’de küçük bir kafe açma fikri.',
  nodeType: 'business_idea' as const,
  tags: ['kafe', 'kadıköy'],
  questions: ['Bütçen nedir?'],
};

describe('buildClassificationPatch', () => {
  it('fills an empty title and upgrades the default node type', () => {
    const patch = buildClassificationPatch({
      currentNodeType: 'quick_thought',
      currentTitle: '   ',
      metadata: { source: 'mobile' },
      enrichment,
      provider: 'google',
      model: 'gemini-3.5-flash-lite',
      appliedAt: new Date('2026-12-13T17:00:00.000Z'),
    });

    expect(patch.title).toBe('Kadıköy kafe fikri');
    expect(patch.node_type).toBe('business_idea');
    expect(patch.metadata.ai).toMatchObject({
      summary: enrichment.summary,
      tags: enrichment.tags,
      questions: enrichment.questions,
      provider: 'google',
      model: 'gemini-3.5-flash-lite',
    });
    expect((patch.metadata as Record<string, unknown>).source).toBe('mobile');
  });

  it('never overwrites a user title and keeps an explicit node type', () => {
    const patch = buildClassificationPatch({
      currentNodeType: 'project',
      currentTitle: 'Kullanıcı başlığı',
      metadata: null,
      enrichment: {
        ...enrichment,
        tags: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'],
        questions: ['1', '2', '3', '4', '5', '6'],
      },
      provider: 'stub',
      model: 'stub-deterministic',
      appliedAt: new Date('2026-12-13T17:00:00.000Z'),
    });

    expect(patch.title).toBeUndefined();
    expect(patch.node_type).toBeUndefined();
    expect(patch.metadata.ai.tags).toHaveLength(8);
    expect(patch.metadata.ai.questions).toHaveLength(5);
  });

  it('does not downgrade to quick_thought', () => {
    const patch = buildClassificationPatch({
      currentNodeType: 'quick_thought',
      currentTitle: 'Kullanıcı başlığı',
      metadata: {},
      enrichment: { ...enrichment, nodeType: 'quick_thought' },
      provider: 'stub',
      model: 'stub-deterministic',
      appliedAt: new Date('2026-12-13T17:00:00.000Z'),
    });

    expect(patch.node_type).toBeUndefined();
    expect(patch.title).toBeUndefined();
  });
});

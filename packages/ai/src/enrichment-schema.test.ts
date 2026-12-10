import { describe, expect, it } from 'vitest';
import { Layer1EnrichmentSchema } from './enrichment-schema';

const valid = {
  title: 'Kafe fikri',
  summary: 'Kadıköy’de küçük bir kafe açma fikri.',
  nodeType: 'business_idea',
  tags: ['kafe', 'kadıköy'],
  questions: ['Bütçen nedir?'],
};

describe('Layer1EnrichmentSchema', () => {
  it('accepts a valid enrichment payload', () => {
    const parsed = Layer1EnrichmentSchema.parse(valid);
    expect(parsed.nodeType).toBe('business_idea');
    expect(parsed.tags).toEqual(['kafe', 'kadıköy']);
  });

  it('rejects unknown node types', () => {
    expect(Layer1EnrichmentSchema.safeParse({ ...valid, nodeType: 'note' }).success).toBe(false);
  });

  it('rejects empty titles and summaries', () => {
    expect(Layer1EnrichmentSchema.safeParse({ ...valid, title: '   ' }).success).toBe(false);
    expect(Layer1EnrichmentSchema.safeParse({ ...valid, summary: '' }).success).toBe(false);
  });

  it('caps tags and questions', () => {
    expect(
      Layer1EnrichmentSchema.safeParse({ ...valid, tags: Array.from({ length: 9 }, () => 'x') })
        .success,
    ).toBe(false);
    expect(
      Layer1EnrichmentSchema.safeParse({
        ...valid,
        questions: Array.from({ length: 6 }, () => 'q'),
      }).success,
    ).toBe(false);
  });

  it('allows empty tags and questions', () => {
    expect(Layer1EnrichmentSchema.safeParse({ ...valid, tags: [], questions: [] }).success).toBe(
      true,
    );
  });

  it('strips unknown fields', () => {
    const parsed = Layer1EnrichmentSchema.parse({ ...valid, injected: 'value' });
    expect(parsed).not.toHaveProperty('injected');
  });
});

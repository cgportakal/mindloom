import { describe, expect, it } from 'vitest';
import { parseArticleMarkdown, parseInlineMarkdown } from './article-markdown';

describe('parseArticleMarkdown', () => {
  it('parses headings, paragraphs, lists, quotes, code and dividers', () => {
    const blocks = parseArticleMarkdown(
      [
        '## Başlık',
        '',
        'Bir paragraf',
        'ikinci satır',
        '',
        '- bir',
        '- iki',
        '',
        '> alıntı',
        '',
        '```',
        'kod',
        '```',
        '',
        '---',
      ].join('\n'),
    );

    expect(blocks).toEqual([
      { type: 'heading', level: 2, text: 'Başlık' },
      { type: 'paragraph', text: 'Bir paragraf ikinci satır' },
      { type: 'list', items: ['bir', 'iki'] },
      { type: 'quote', text: 'alıntı' },
      { type: 'code', text: 'kod' },
      { type: 'divider' },
    ]);
  });

  it('parses level 3 headings', () => {
    expect(parseArticleMarkdown('### Alt başlık')).toEqual([
      { type: 'heading', level: 3, text: 'Alt başlık' },
    ]);
  });

  it('terminates on dash lines that are not dividers', () => {
    expect(parseArticleMarkdown('----')).toEqual([{ type: 'paragraph', text: '----' }]);
    expect(parseArticleMarkdown('---note')).toEqual([{ type: 'paragraph', text: '---note' }]);
    expect(parseArticleMarkdown('---\ntext')).toEqual([
      { type: 'divider' },
      { type: 'paragraph', text: 'text' },
    ]);
  });
});

describe('parseInlineMarkdown', () => {
  it('parses strong, emphasis, code and links', () => {
    expect(parseInlineMarkdown('a **b** *c* `d` [e](https://example.com)')).toEqual([
      { type: 'text', text: 'a ' },
      { type: 'strong', text: 'b' },
      { type: 'text', text: ' ' },
      { type: 'em', text: 'c' },
      { type: 'text', text: ' ' },
      { type: 'code', text: 'd' },
      { type: 'text', text: ' ' },
      { type: 'link', text: 'e', href: 'https://example.com' },
    ]);
  });

  it('keeps safe relative links and rejects javascript urls', () => {
    expect(parseInlineMarkdown('[e](/ideas)')).toEqual([
      { type: 'link', text: 'e', href: '/ideas' },
    ]);
    expect(parseInlineMarkdown('[e](javascript:alert(1))')).toEqual([
      { type: 'text', text: '[e](javascript:alert(1))' },
    ]);
  });

  it('rejects protocol-relative and backslash links', () => {
    for (const target of ['//evil.com/login', '/\\evil.com', '\\\\evil.com']) {
      const tokens = parseInlineMarkdown(`[e](${target})`);
      expect(tokens.some((token) => token.type === 'link'), target).toBe(false);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { buildTokenCss } from './css';
import { colors, spacing } from './index';

describe('buildTokenCss', () => {
  it('maps shared colors and spacing to CSS custom properties', () => {
    const css = buildTokenCss();
    expect(css).toContain('color-scheme: dark;');
    expect(css).toContain(`--background: ${colors.background};`);
    expect(css).toContain(`--surface: ${colors.surface};`);
    expect(css).toContain(`--primary: ${colors.primary};`);
    expect(css).toContain(`--text: ${colors.text};`);
    expect(css).toContain(`--muted: ${colors.mutedText};`);
    expect(css).toContain(`--border: ${colors.border};`);
    expect(css).toContain(`--success: ${colors.success};`);
    expect(css).toContain(`--danger: ${colors.danger};`);
    expect(css).toContain(`--space-xs: ${spacing.xs}px;`);
    expect(css).toContain(`--space-xl: ${spacing.xl}px;`);
  });
});

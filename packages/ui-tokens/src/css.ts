import { colors, spacing } from './index';

/** Generates the web CSS custom properties from the shared mobile/web design tokens. */
export function buildTokenCss(): string {
  const lines = [
    ':root {',
    '  color-scheme: dark;',
    `  --background: ${colors.background};`,
    `  --surface: ${colors.surface};`,
    `  --primary: ${colors.primary};`,
    `  --primary-text: ${colors.primaryText};`,
    `  --text: ${colors.text};`,
    `  --muted: ${colors.mutedText};`,
    `  --border: ${colors.border};`,
    `  --success: ${colors.success};`,
    `  --danger: ${colors.danger};`,
    `  --space-xs: ${spacing.xs}px;`,
    `  --space-sm: ${spacing.sm}px;`,
    `  --space-md: ${spacing.md}px;`,
    `  --space-lg: ${spacing.lg}px;`,
    `  --space-xl: ${spacing.xl}px;`,
    '}',
  ];
  return lines.join('\n');
}

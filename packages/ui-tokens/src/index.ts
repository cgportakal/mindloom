export const colors = {
  background: '#0B1020',
  surface: '#121A2E',
  primary: '#7C5CFF',
  primaryText: '#FFFFFF',
  text: '#E8ECFF',
  mutedText: '#AAB4D4',
  border: '#273354',
  success: '#4ADE80',
  danger: '#F87171',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export { buildTokenCss } from './css';

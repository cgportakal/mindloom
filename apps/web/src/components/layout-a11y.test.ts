import { createElement } from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AppSkeleton } from './app-skeleton';
import { LiveStatus } from './live-status';

describe('LiveStatus', () => {
  it('renders error status as assertive alert with retry action', () => {
    const html = renderToStaticMarkup(
      createElement(LiveStatus, {
        message: 'Kayıt başarısız',
        tone: 'error',
        retryLabel: 'Yeniden dene',
        onRetry: () => undefined,
      }),
    );

    expect(html).toContain('role="alert"');
    expect(html).toContain('aria-live="assertive"');
    expect(html).toContain('Yeniden dene');
    expect(html).toContain('status-error');
  });

  it('renders success status as polite status without retry', () => {
    const html = renderToStaticMarkup(
      createElement(LiveStatus, { message: 'Kaydedildi', tone: 'success' }),
    );

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('status-success');
    expect(html).not.toContain('<button');
  });
});

describe('AppSkeleton', () => {
  it('renders a busy skeleton with single-column list layout', () => {
    const html = renderToStaticMarkup(
      createElement(AppSkeleton, { label: 'Yükleniyor...', variant: 'list' }),
    );

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('Yükleniyor...');
    expect(html).toContain('workshop-single');
  });

  it('keeps topbar wrapping and single-column CSS rules', () => {
    const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

    expect(css).toMatch(/\.topbar\s*\{[^}]*flex-wrap:\s*wrap/);
    expect(css).toContain('.workshop.workshop-single');
    expect(css).toContain('.topbar-nav');
  });
});

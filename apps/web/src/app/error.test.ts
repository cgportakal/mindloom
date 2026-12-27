import { createElement } from 'react';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/link', async () => {
  const React = await import('react');
  return {
    default: ({
      href,
      children,
      ...rest
    }: {
      href: string;
      children?: ReactNode;
      [key: string]: unknown;
    }) => React.createElement('a', { href, ...rest }, children),
  };
});

import ErrorPage from './error';
import GlobalError from './global-error';

describe('error boundaries', () => {
  it('renders localized error UI with a retry button', () => {
    const html = renderToStaticMarkup(
      createElement(ErrorPage, {
        error: new Error('simulated render failure'),
        reset: () => undefined,
      }),
    );

    expect(html).toContain('Bir şeyler ters gitti');
    expect(html).toContain('İçerik yüklenirken beklenmeyen bir hata oluştu.');
    expect(html).toContain('Tekrar dene');
    expect(html).toContain('Atölyeye dön');
    expect(html).toContain('role="alert"');
  });

  it('global error renders its own html/body and retry action', () => {
    const html = renderToStaticMarkup(
      createElement(GlobalError, {
        error: new Error('simulated root failure'),
        reset: () => undefined,
      }),
    );

    expect(html).toContain('<html lang="tr">');
    expect(html).toContain('<body');
    expect(html).toContain('Bir şeyler ters gitti');
    expect(html).toContain('Tekrar dene');
  });
});

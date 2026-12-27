import { describe, expect, it } from 'vitest';
import { getMessages } from '@mindloom/shared';
import {
  buildNotFoundHtml,
  isMalformedIdeaPath,
  resolveLocaleFromCookie,
} from './idea-route';

describe('isMalformedIdeaPath', () => {
  it('flags invalid idea identifiers before streaming starts', () => {
    expect(isMalformedIdeaPath('/ideas/not-a-uuid')).toBe(true);
    expect(isMalformedIdeaPath('/ideas/not-a-uuid/merge')).toBe(true);
    expect(isMalformedIdeaPath('/ideas/not-a-uuid/versions/also-bad')).toBe(true);
    expect(isMalformedIdeaPath('/ideas/%E0%A4%A')).toBe(true);
  });

  it('keeps valid idea routes and unrelated paths out of the guard', () => {
    expect(
      isMalformedIdeaPath('/ideas/11111111-1111-4111-8111-111111111111'),
    ).toBe(false);
    expect(
      isMalformedIdeaPath(
        '/ideas/11111111-1111-4111-8111-111111111111/versions/22222222-2222-4222-8222-222222222222',
      ),
    ).toBe(false);
    expect(isMalformedIdeaPath('/')).toBe(false);
    expect(isMalformedIdeaPath('/ideas')).toBe(false);
    expect(isMalformedIdeaPath('/media')).toBe(false);
    expect(isMalformedIdeaPath('/ideas-archive')).toBe(false);
  });
});

describe('buildNotFoundHtml', () => {
  it('localizes the proxy 404 response for both supported locales', () => {
    const trHtml = buildNotFoundHtml('tr');
    const enHtml = buildNotFoundHtml('en');

    expect(trHtml).toContain('<html lang="tr">');
    expect(trHtml).toContain(getMessages('tr').notFoundTitle);
    expect(trHtml).toContain(getMessages('tr').backToWorkshop);
    expect(enHtml).toContain('<html lang="en">');
    expect(enHtml).toContain(getMessages('en').notFoundBody);
    expect(resolveLocaleFromCookie('en')).toBe('en');
    expect(resolveLocaleFromCookie('de')).toBe('tr');
    expect(resolveLocaleFromCookie(undefined)).toBe('tr');
  });
});

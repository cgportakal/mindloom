import { describe, expect, it } from 'vitest';
import { getMessages } from '@mindloom/shared';
import { authorKindLabel, versionLabel } from './labels';

const messages = getMessages('tr');

describe('versionLabel', () => {
  it('formats version numbers', () => {
    expect(versionLabel(1)).toBe('v1');
    expect(versionLabel(7)).toBe('v7');
  });
});

describe('authorKindLabel', () => {
  it('labels the AI synthesis versions', () => {
    expect(authorKindLabel('ai_synthesis', messages)).toBe(messages.versionAuthorAi);
  });

  it('labels rollback versions', () => {
    expect(authorKindLabel('rollback', messages)).toBe(messages.versionAuthorRollback);
  });

  it('defaults to the user label', () => {
    expect(authorKindLabel('user', messages)).toBe(messages.versionAuthorUser);
  });
});

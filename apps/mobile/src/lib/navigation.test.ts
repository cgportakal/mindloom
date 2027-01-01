import { describe, expect, it } from 'vitest';
import { getMessages } from '@mindloom/shared';
import { appDestinationLabel } from './navigation';

describe('appDestinationLabel', () => {
  it('maps root navigation destinations to localized labels', () => {
    const tr = getMessages('tr');
    const en = getMessages('en');

    expect(appDestinationLabel('/', tr)).toBe(tr.mobileCaptureLink);
    expect(appDestinationLabel('/ideas', tr)).toBe(tr.mobileIdeasTitle);
    expect(appDestinationLabel('/vault', tr)).toBe(tr.mobileVaultTitle);
    expect(appDestinationLabel('/ideas', en)).toBe(en.mobileIdeasTitle);
    expect(appDestinationLabel('/vault', en)).toBe(en.mobileVaultTitle);
  });
});

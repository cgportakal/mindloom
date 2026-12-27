import { describe, expect, it } from 'vitest';
import {
  createLatestWinsGuard,
  mergeLoadedDocument,
  refreshTargetsForPanel,
  shouldApplyLoadedDocument,
} from './idea-detail-sync';

describe('createLatestWinsGuard', () => {
  it('discards a stale overlapping load response in favor of the latest one', () => {
    const guard = createLatestWinsGuard();
    const first = guard.begin();
    const second = guard.begin();
    const applied: string[] = [];

    if (guard.isLatest(first)) {
      applied.push('stale-first');
    }
    if (guard.isLatest(second)) {
      applied.push('latest-second');
    }

    expect(applied).toEqual(['latest-second']);
  });

  it('invalidates in-flight work on unmount or reset', () => {
    const guard = createLatestWinsGuard();
    const token = guard.begin();

    expect(guard.isLatest(token)).toBe(true);
    guard.invalidate();
    expect(guard.isLatest(token)).toBe(false);
  });
});

describe('editor document sync', () => {
  const current = { title: 'Taslak başlık', content: 'Kullanıcı yazıyor...' };
  const loaded = { title: 'Sunucudaki başlık', content: 'Sunucudan gelen içerik' };

  it('keeps the user typing when a background load finishes', () => {
    expect(shouldApplyLoadedDocument({ editing: true, dirty: true })).toBe(false);
    expect(
      mergeLoadedDocument({ editing: true, dirty: true, loaded, current }),
    ).toEqual({ applied: false, ...current });
  });

  it('protects dirty or actively edited drafts even before the next keystroke', () => {
    expect(
      mergeLoadedDocument({ editing: false, dirty: true, loaded, current }),
    ).toEqual({ applied: false, ...current });
    expect(
      mergeLoadedDocument({ editing: true, dirty: false, loaded, current }),
    ).toEqual({ applied: false, ...current });
  });

  it('applies server document values only when the editor is clean', () => {
    expect(shouldApplyLoadedDocument({ editing: false, dirty: false })).toBe(true);
    expect(
      mergeLoadedDocument({ editing: false, dirty: false, loaded, current }),
    ).toEqual({ applied: true, ...loaded });
  });
});

describe('refreshTargetsForPanel', () => {
  it('maps each AI panel to only the slices its action can change', () => {
    expect(refreshTargetsForPanel('socratic')).toEqual(['idea', 'timeline', 'versions']);
    expect(refreshTargetsForPanel('synthesis')).toEqual(['idea', 'versions']);
    expect(refreshTargetsForPanel('advisoryPivot')).toEqual(['idea', 'timeline', 'versions']);
    expect(refreshTargetsForPanel('actionPlan')).toEqual(['idea', 'timeline']);
  });
});

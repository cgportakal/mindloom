import { describe, expect, it } from 'vitest';
import { validateStageChange } from './stage-change';

describe('validateStageChange', () => {
  it('accepts a different valid stage', () => {
    expect(validateStageChange('sprout', 'seed')).toEqual({ ok: true, stage: 'sprout' });
    expect(validateStageChange('project', 'sprout')).toEqual({ ok: true, stage: 'project' });
    expect(validateStageChange('archived', 'project')).toEqual({ ok: true, stage: 'archived' });
  });

  it('accepts moving back to an earlier stage', () => {
    expect(validateStageChange('seed', 'project')).toEqual({ ok: true, stage: 'seed' });
  });

  it('rejects unknown stages', () => {
    expect(validateStageChange('done', 'seed')).toEqual({ ok: false, code: 'INVALID_STAGE' });
    expect(validateStageChange('', 'seed')).toEqual({ ok: false, code: 'INVALID_STAGE' });
    expect(validateStageChange(null, 'seed')).toEqual({ ok: false, code: 'INVALID_STAGE' });
    expect(validateStageChange(42, 'seed')).toEqual({ ok: false, code: 'INVALID_STAGE' });
  });

  it('rejects a no-op change', () => {
    expect(validateStageChange('seed', 'seed')).toEqual({ ok: false, code: 'SAME_STAGE' });
  });

  it('accepts a valid stage even when the stored stage is unknown', () => {
    expect(validateStageChange('seed', 'legacy_stage')).toEqual({ ok: true, stage: 'seed' });
  });
});

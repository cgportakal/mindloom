import { describe, expect, it } from 'vitest';
import { validateBranchInput } from './branch';

describe('validateBranchInput', () => {
  it('accepts a minimal branch', () => {
    expect(validateBranchInput(' b-plan ', 'B Planı', '')).toEqual({
      ok: true,
      name: 'b-plan',
      title: 'B Planı',
      hypothesis: null,
    });
  });

  it('trims the hypothesis', () => {
    expect(validateBranchInput('b-plan', 'B Planı', '  Paket servis  ')).toEqual({
      ok: true,
      name: 'b-plan',
      title: 'B Planı',
      hypothesis: 'Paket servis',
    });
  });

  it('rejects an empty name', () => {
    expect(validateBranchInput('   ', 'Başlık', '')).toEqual({
      ok: false,
      code: 'INVALID_NAME',
    });
  });

  it('rejects a name that is too long', () => {
    expect(validateBranchInput('x'.repeat(81), 'Başlık', '')).toEqual({
      ok: false,
      code: 'NAME_TOO_LONG',
    });
  });

  it('rejects an empty title', () => {
    expect(validateBranchInput('b-plan', '  ', '')).toEqual({
      ok: false,
      code: 'INVALID_TITLE',
    });
  });

  it('rejects a title that is too long', () => {
    expect(validateBranchInput('b-plan', 'x'.repeat(201), '')).toEqual({
      ok: false,
      code: 'TITLE_TOO_LONG',
    });
  });

  it('rejects a hypothesis that is too long', () => {
    expect(validateBranchInput('b-plan', 'B Planı', 'x'.repeat(1001))).toEqual({
      ok: false,
      code: 'HYPOTHESIS_TOO_LONG',
    });
  });
});

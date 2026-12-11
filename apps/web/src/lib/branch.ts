export const MAX_BRANCH_NAME = 80;
export const MAX_BRANCH_TITLE = 200;
export const MAX_BRANCH_HYPOTHESIS = 1000;

export type BranchValidationError =
  | 'INVALID_NAME'
  | 'NAME_TOO_LONG'
  | 'INVALID_TITLE'
  | 'TITLE_TOO_LONG'
  | 'HYPOTHESIS_TOO_LONG';

export type BranchValidation =
  | { ok: true; name: string; title: string; hypothesis: string | null }
  | { ok: false; code: BranchValidationError };

export function validateBranchInput(
  rawName: unknown,
  rawTitle: unknown,
  rawHypothesis: unknown,
): BranchValidation {
  if (typeof rawName !== 'string' || typeof rawTitle !== 'string') {
    return { ok: false, code: 'INVALID_NAME' };
  }

  const name = rawName.trim();
  const title = rawTitle.trim();

  if (!name) {
    return { ok: false, code: 'INVALID_NAME' };
  }

  if (name.length > MAX_BRANCH_NAME) {
    return { ok: false, code: 'NAME_TOO_LONG' };
  }

  if (!title) {
    return { ok: false, code: 'INVALID_TITLE' };
  }

  if (title.length > MAX_BRANCH_TITLE) {
    return { ok: false, code: 'TITLE_TOO_LONG' };
  }

  const hypothesis = typeof rawHypothesis === 'string' ? rawHypothesis.trim() : '';

  if (hypothesis.length > MAX_BRANCH_HYPOTHESIS) {
    return { ok: false, code: 'HYPOTHESIS_TOO_LONG' };
  }

  return {
    ok: true,
    name,
    title,
    hypothesis: hypothesis || null,
  };
}

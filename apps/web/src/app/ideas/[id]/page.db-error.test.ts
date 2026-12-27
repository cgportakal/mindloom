import { beforeEach, describe, expect, it, vi } from 'vitest';

const notFound = vi.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});
const redirect = vi.fn(() => {
  throw new Error('NEXT_REDIRECT');
});
const getUser = vi.fn();
const maybeSingle = vi.fn();
const from = vi.fn();

vi.mock('next/navigation', () => ({
  notFound: () => notFound(),
  redirect: () => redirect(),
}));

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn(() => ({ value: 'tr' })),
  })),
}));

vi.mock('../../../lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser },
    from,
    rpc: vi.fn(),
  })),
}));

vi.mock('../../../lib/vault-server', () => ({
  isVaultUnlocked: vi.fn(async () => false),
}));

import IdeaDetailPage from './page';

const IDEA_ID = '11111111-1111-4111-8111-111111111111';

describe('IdeaDetailPage database error handling', () => {
  beforeEach(() => {
    notFound.mockClear();
    redirect.mockClear();
    getUser.mockReset();
    maybeSingle.mockReset();
    from.mockReset();

    getUser.mockResolvedValue({ data: { user: { id: 'user-1' } } });
    from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle,
    });
  });

  it('throws a reported query error instead of rendering notFound on a DB failure', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    maybeSingle.mockResolvedValue({
      data: null,
      error: { message: 'simulated database outage', code: '08006' },
    });

    await expect(
      IdeaDetailPage({ params: Promise.resolve({ id: IDEA_ID }) }),
    ).rejects.toThrow('Supabase query failed: idea.access');

    expect(notFound).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(String(consoleError.mock.calls[0]?.[0])).toContain('idea.access');
    consoleError.mockRestore();
  });

  it('still calls notFound when the access query simply has no row', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });

    await expect(
      IdeaDetailPage({ params: Promise.resolve({ id: IDEA_ID }) }),
    ).rejects.toThrow('NEXT_NOT_FOUND');

    expect(notFound).toHaveBeenCalledTimes(1);
  });
});

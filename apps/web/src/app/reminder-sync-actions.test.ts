import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  user: { id: 'user-1' } as { id: string } | null,
  updatedRows: [{ id: 'rem-1' }] as Array<{ id: string }> | null,
  updateError: null as { message: string } | null,
  updatePayload: null as Record<string, unknown> | null,
  updateFilters: [] as Array<[string, unknown]>,
  revalidatePath: vi.fn(),
  logError: vi.fn(),
}));

vi.mock('next/cache', () => ({ revalidatePath: h.revalidatePath }));
vi.mock('../lib/observability', () => ({ reportServerError: h.logError }));
vi.mock('../lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: vi.fn(async () => ({ data: { user: h.user } })),
    },
    from: vi.fn(() => ({
      update: vi.fn((payload: Record<string, unknown>) => {
        h.updatePayload = payload;
        h.updateFilters = [];
        const chain = {
          eq: vi.fn((column: string, value: unknown) => {
            h.updateFilters.push([column, value]);
            return chain;
          }),
          lte: vi.fn((column: string, value: unknown) => {
            h.updateFilters.push([`lte:${column}`, value]);
            return {
              select: vi.fn(async () => ({ data: h.updatedRows, error: h.updateError })),
            };
          }),
        };
        return chain;
      }),
    })),
  })),
}));

import { markDueReminders } from './reminder-sync-actions';

describe('markDueReminders', () => {
  beforeEach(() => {
    h.user = { id: 'user-1' };
    h.updatedRows = [{ id: 'rem-1' }];
    h.updateError = null;
    h.updatePayload = null;
    h.updateFilters = [];
    h.revalidatePath.mockClear();
    h.logError.mockClear();
  });

  it('marks only the signed-in users due pending reminders as sent', async () => {
    const result = await markDueReminders();

    expect(result).toBe(1);
    expect(h.updatePayload).toMatchObject({ status: 'sent' });
    expect(typeof h.updatePayload?.last_sent_at).toBe('string');
    expect(h.updateFilters).toEqual(
      expect.arrayContaining([
        ['user_id', 'user-1'],
        ['status', 'pending'],
      ]),
    );
    expect(h.updateFilters.some(([key]) => key === 'lte:remind_at')).toBe(true);
    expect(h.revalidatePath).toHaveBeenCalledWith('/');
  });

  it('returns zero without writing when there is no user', async () => {
    h.user = null;
    const result = await markDueReminders();
    expect(result).toBe(0);
    expect(h.updatePayload).toBeNull();
  });

  it('reports server errors and returns zero without revalidating', async () => {
    h.updateError = { message: 'db down' };
    const result = await markDueReminders();

    expect(result).toBe(0);
    expect(h.logError).toHaveBeenCalledWith(
      h.updateError,
      expect.objectContaining({
        action: 'home.reminders.markDue',
        route: '/',
        method: 'POST',
        routeType: 'action',
      }),
    );
    expect(h.revalidatePath).not.toHaveBeenCalled();
  });
});

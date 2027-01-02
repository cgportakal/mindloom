import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const h = vi.hoisted(() => ({
  createSupabaseServerClient: vi.fn(),
  getStripeConfig: vi.fn(),
  createStripeCheckoutSession: vi.fn(),
}));

vi.mock('../../../../lib/supabase/server', () => ({
  createSupabaseServerClient: h.createSupabaseServerClient,
}));
vi.mock('../../../../lib/billing/stripe', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../../lib/billing/stripe')>();
  return {
    ...actual,
    getStripeConfig: h.getStripeConfig,
    createStripeCheckoutSession: h.createStripeCheckoutSession,
  };
});

import { POST } from './route';

const workspaceId = '11111111-1111-4111-8111-111111111111';

function request(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest('http://localhost/api/billing/checkout', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'localhost', origin: 'http://localhost', ...headers },
    body: JSON.stringify(body),
  });
}

function supabaseMock(workspace: unknown = { id: workspaceId }) {
  const maybeSingle = vi.fn(async () => ({ data: workspace, error: null }));
  const secondEq = vi.fn(() => ({ maybeSingle }));
  const firstEq = vi.fn(() => ({ eq: secondEq }));
  const select = vi.fn(() => ({ eq: firstEq }));
  return {
    auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-1', email: 'u@example.com' } } })) },
    from: vi.fn(() => ({ select })),
  };
}

describe('POST /api/billing/checkout', () => {
  beforeEach(() => {
    h.createSupabaseServerClient.mockReset();
    h.getStripeConfig.mockReset();
    h.createStripeCheckoutSession.mockReset();
  });

  it('rejects cross-origin requests before auth', async () => {
    const response = await POST(
      request({ workspaceId, planTier: 'team_studio' }, { origin: 'https://evil.example' }),
    );
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'CROSS_ORIGIN_FORBIDDEN' });
    expect(h.createSupabaseServerClient).not.toHaveBeenCalled();
  });

  it('requires auth and a valid paid plan', async () => {
    h.createSupabaseServerClient.mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: null } })) },
    });
    const unauth = await POST(request({ workspaceId, planTier: 'team_studio' }));
    expect(unauth.status).toBe(401);

    h.createSupabaseServerClient.mockResolvedValue(supabaseMock());
    const invalid = await POST(request({ workspaceId, planTier: 'free_byok' }));
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({ error: 'INVALID_CHECKOUT_REQUEST' });
  });

  it('creates a checkout session only for the owner workspace and configured provider', async () => {
    h.createSupabaseServerClient.mockResolvedValue(supabaseMock());
    h.getStripeConfig.mockReturnValue({
      secretKey: 'sk_test',
      webhookSecret: null,
      priceIds: { personal_pro: 'price_pro', team_studio: 'price_team' },
    });
    h.createStripeCheckoutSession.mockResolvedValue({
      id: 'cs_1',
      url: 'https://checkout.stripe.test/session',
    });

    const response = await POST(request({ workspaceId, planTier: 'team_studio' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: 'https://checkout.stripe.test/session' });
    expect(h.createStripeCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId,
        planTier: 'team_studio',
        customerEmail: 'u@example.com',
        successUrl: 'http://localhost/settings/plan?billing=success',
      }),
    );

    h.createSupabaseServerClient.mockResolvedValue(supabaseMock(null));
    const missing = await POST(request({ workspaceId, planTier: 'team_studio' }));
    expect(missing.status).toBe(404);
  });

  it('fails closed when Stripe is not configured', async () => {
    h.createSupabaseServerClient.mockResolvedValue(supabaseMock());
    h.getStripeConfig.mockReturnValue(null);
    const response = await POST(request({ workspaceId, planTier: 'team_studio' }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'BILLING_PROVIDER_NOT_CONFIGURED' });
  });
});

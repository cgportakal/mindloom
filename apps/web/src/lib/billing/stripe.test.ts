import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  createStripeCheckoutSession,
  getStripeConfig,
  isStripeCheckoutConfigured,
  mapStripeEventToEntitlement,
  StripeBillingError,
  verifyStripeSignature,
} from './stripe';

const config = {
  secretKey: 'sk_test_123',
  webhookSecret: 'whsec_test',
  priceIds: { personal_pro: 'price_pro', team_studio: 'price_team' },
};
const now = 1_700_000_000;

function signed(payload: string, timestamp: number, secret = 'whsec_test') {
  const signature = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

describe('Stripe config and checkout', () => {
  it('requires secret and price ids for checkout configuration', () => {
    expect(getStripeConfig({})).toBeNull();
    expect(isStripeCheckoutConfigured({ STRIPE_SECRET_KEY: 'sk_test' })).toBe(false);
    expect(
      isStripeCheckoutConfigured({
        STRIPE_SECRET_KEY: 'sk_test',
        STRIPE_PRICE_PERSONAL_PRO: 'price_pro',
        STRIPE_PRICE_TEAM_STUDIO: 'price_team',
      }),
    ).toBe(true);
  });

  it('creates a subscription checkout session with metadata', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ id: 'cs_1', url: 'https://checkout.stripe.test/session' }),
    }));
    const session = await createStripeCheckoutSession({
      config,
      workspaceId: '11111111-1111-4111-8111-111111111111',
      planTier: 'team_studio',
      customerEmail: 'owner@example.com',
      successUrl: 'https://app.example/settings/plan?billing=success',
      cancelUrl: 'https://app.example/settings/plan?billing=cancel',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(session).toEqual({ id: 'cs_1', url: 'https://checkout.stripe.test/session' });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.stripe.com/v1/checkout/sessions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk_test_123');
    const body = String(init.body);
    expect(body).toContain('metadata%5Bworkspace_id%5D=11111111-1111-4111-8111-111111111111');
    expect(body).toContain('metadata%5Bplan_tier%5D=team_studio');
    expect(body).toContain('line_items%5B0%5D%5Bprice%5D=price_team');
  });

  it('fails closed when price is missing', async () => {
    await expect(
      createStripeCheckoutSession({
        config: { ...config, priceIds: { personal_pro: 'price_pro' } },
        workspaceId: 'ws-1',
        planTier: 'team_studio',
        successUrl: 'https://app.example/ok',
        cancelUrl: 'https://app.example/cancel',
      }),
    ).rejects.toMatchObject({ code: 'STRIPE_PRICE_NOT_CONFIGURED' });
  });
});

describe('Stripe webhook signature', () => {
  const payload = JSON.stringify({ id: 'evt_1' });

  it('accepts valid signatures within tolerance and rejects tampered/expired ones', () => {
    const header = signed(payload, now);
    expect(verifyStripeSignature(payload, header, 'whsec_test', { nowSeconds: now })).toBe(true);
    expect(verifyStripeSignature(payload + 'x', header, 'whsec_test', { nowSeconds: now })).toBe(false);
    expect(verifyStripeSignature(payload, header, 'whsec_test', { nowSeconds: now + 301 })).toBe(false);
    expect(verifyStripeSignature(payload, null, 'whsec_test', { nowSeconds: now })).toBe(false);
  });
});

describe('Stripe event mapping', () => {
  it('maps checkout and subscription events to entitlement updates', () => {
    const checkout = mapStripeEventToEntitlement(
      {
        id: 'evt_checkout',
        type: 'checkout.session.completed',
        data: {
          object: {
            client_reference_id: 'ws-1',
            subscription: 'sub_1',
            customer: 'cus_1',
            metadata: { plan_tier: 'personal_pro' },
          },
        },
      },
      config,
    );
    expect(checkout).toMatchObject({
      workspaceId: 'ws-1',
      subscriptionId: 'sub_1',
      planTier: 'personal_pro',
      status: 'active',
      monthlyAiCreditLimitUsd: 15,
    });

    const updated = mapStripeEventToEntitlement(
      {
        id: 'evt_sub_update',
        type: 'customer.subscription.updated',
        data: {
          object: {
            id: 'sub_1',
            customer: 'cus_1',
            status: 'active',
            current_period_end: now,
            cancel_at_period_end: false,
            metadata: { workspace_id: 'ws-1', plan_tier: 'team_studio' },
            items: { data: [{ price: { id: 'price_team' } }] },
          },
        },
      },
      config,
    );
    expect(updated).toMatchObject({
      planTier: 'team_studio',
      monthlyAiCreditLimitUsd: 50,
      currentPeriodEnd: new Date(now * 1000).toISOString(),
      priceId: 'price_team',
    });

    const deleted = mapStripeEventToEntitlement(
      {
        id: 'evt_sub_deleted',
        type: 'customer.subscription.deleted',
        data: {
          object: { id: 'sub_1', customer: 'cus_1', status: 'canceled', metadata: { workspace_id: 'ws-1' } },
        },
      },
      config,
    );
    expect(deleted).toMatchObject({ planTier: 'free_byok', status: 'canceled', monthlyAiCreditLimitUsd: 0 });
  });

  it('ignores unknown or incomplete events', () => {
    expect(mapStripeEventToEntitlement({ id: 'evt', type: 'invoice.paid', data: { object: {} } }, config)).toBeNull();
    expect(mapStripeEventToEntitlement({ id: 'evt', type: 'checkout.session.completed', data: { object: {} } }, config)).toBeNull();
  });
});

describe('StripeBillingError', () => {
  it('exposes a code', () => {
    expect(new StripeBillingError('X').code).toBe('X');
  });
});

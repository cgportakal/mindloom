import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const h = vi.hoisted(() => ({
  rpc: vi.fn(),
  createSupabaseAdminClient: vi.fn(),
}));

vi.mock('../../../../lib/supabase/admin', () => ({
  createSupabaseAdminClient: h.createSupabaseAdminClient,
}));
vi.mock('server-only', () => ({}));

import { POST } from './route';

const workspaceId = '11111111-1111-4111-8111-111111111111';

function stripeSignature(payload: string, timestamp = Math.floor(Date.now() / 1000), secret = 'whsec_test') {
  const signature = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

function webhookRequest(payload: string, signature = stripeSignature(payload)) {
  return new NextRequest('http://localhost/api/billing/webhook', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'stripe-signature': signature },
    body: payload,
  });
}

const subscriptionEvent = JSON.stringify({
  id: 'evt_sub_1',
  type: 'customer.subscription.updated',
  data: {
    object: {
      id: 'sub_1',
      customer: 'cus_1',
      status: 'active',
      current_period_end: 1_800_000_000,
      cancel_at_period_end: false,
      metadata: { workspace_id: workspaceId, plan_tier: 'team_studio' },
      items: { data: [{ price: { id: 'price_team' } }] },
    },
  },
});

describe('POST /api/billing/webhook', () => {
  beforeEach(() => {
    h.rpc.mockReset();
    h.createSupabaseAdminClient.mockReset();
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test');
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_test');
    vi.stubEnv('STRIPE_PRICE_PERSONAL_PRO', 'price_pro');
    vi.stubEnv('STRIPE_PRICE_TEAM_STUDIO', 'price_team');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('rejects invalid signatures', async () => {
    const response = await POST(webhookRequest(subscriptionEvent, 't=1,v1=bad'));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'INVALID_SIGNATURE' });
    expect(h.createSupabaseAdminClient).not.toHaveBeenCalled();
  });

  it('applies signed subscription events through the service-only RPC', async () => {
    h.createSupabaseAdminClient.mockReturnValue({ rpc: h.rpc });
    h.rpc.mockResolvedValue({ data: true, error: null });
    const response = await POST(webhookRequest(subscriptionEvent));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true, applied: true });
    expect(h.rpc).toHaveBeenCalledWith('apply_billing_subscription', {
      p_provider: 'stripe',
      p_event_id: 'evt_sub_1',
      p_event_type: 'customer.subscription.updated',
      p_workspace_id: workspaceId,
      p_provider_subscription_id: 'sub_1',
      p_provider_customer_id: 'cus_1',
      p_provider_price_id: 'price_team',
      p_plan_tier: 'team_studio',
      p_status: 'active',
      p_monthly_ai_credit_limit_usd: 50,
      p_current_period_end: new Date(1_800_000_000 * 1000).toISOString(),
      p_cancel_at_period_end: false,
    });
  });

  it('returns applied=false for duplicate events and fails closed without webhook secret', async () => {
    h.createSupabaseAdminClient.mockReturnValue({ rpc: h.rpc });
    h.rpc.mockResolvedValue({ data: false, error: null });
    const duplicate = await POST(webhookRequest(subscriptionEvent));
    expect(duplicate.status).toBe(200);
    expect(await duplicate.json()).toEqual({ received: true, applied: false });

    vi.stubEnv('STRIPE_WEBHOOK_SECRET', '');
    const unconfigured = await POST(webhookRequest(subscriptionEvent));
    expect(unconfigured.status).toBe(503);
  });
});

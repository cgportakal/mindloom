import { NextResponse, type NextRequest } from 'next/server';
import {
  getStripeConfig,
  mapStripeEventToEntitlement,
  verifyStripeSignature,
} from '../../../../lib/billing/stripe';
import { readTextBodyWithLimit } from '../../../../lib/request-body';
import { createSupabaseAdminClient } from '../../../../lib/supabase/admin';

const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;

export async function POST(request: NextRequest) {
  const config = getStripeConfig();
  if (!config?.webhookSecret) {
    return NextResponse.json({ error: 'BILLING_WEBHOOK_NOT_CONFIGURED' }, { status: 503 });
  }

  const rawBody = await readTextBodyWithLimit(request, MAX_WEBHOOK_BODY_BYTES);
  if (!rawBody.ok) {
    return NextResponse.json(
      { error: rawBody.reason === 'too_large' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_BODY' },
      { status: rawBody.reason === 'too_large' ? 413 : 400 },
    );
  }

  if (!verifyStripeSignature(rawBody.text, request.headers.get('stripe-signature'), config.webhookSecret)) {
    return NextResponse.json({ error: 'INVALID_SIGNATURE' }, { status: 400 });
  }

  let event: unknown;
  try {
    event = JSON.parse(rawBody.text) as unknown;
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const entitlement = mapStripeEventToEntitlement(event, config);
  if (!entitlement) {
    return NextResponse.json({ received: true, ignored: true });
  }

  let admin: ReturnType<typeof createSupabaseAdminClient>;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    return NextResponse.json({ error: 'BILLING_WEBHOOK_NOT_CONFIGURED' }, { status: 503 });
  }

  const { data, error } = await admin.rpc('apply_billing_subscription', {
    p_provider: 'stripe',
    p_event_id: entitlement.eventId,
    p_event_type: entitlement.eventType,
    p_workspace_id: entitlement.workspaceId,
    p_provider_subscription_id: entitlement.subscriptionId,
    p_provider_customer_id: entitlement.customerId,
    p_provider_price_id: entitlement.priceId,
    p_plan_tier: entitlement.planTier,
    p_status: entitlement.status,
    p_monthly_ai_credit_limit_usd: entitlement.monthlyAiCreditLimitUsd,
    p_current_period_end: entitlement.currentPeriodEnd,
    p_cancel_at_period_end: entitlement.cancelAtPeriodEnd,
  });

  if (error) {
    return NextResponse.json({ error: 'BILLING_UPDATE_FAILED' }, { status: 500 });
  }

  return NextResponse.json({ received: true, applied: Boolean(data) });
}

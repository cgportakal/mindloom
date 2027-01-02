import { NextResponse, type NextRequest } from 'next/server';
import { isPaidPlanTier } from '@mindloom/shared';
import {
  createStripeCheckoutSession,
  getStripeConfig,
  StripeBillingError,
} from '../../../../lib/billing/stripe';
import { isUuid } from '../../../../lib/ideas';
import { readJsonBodyWithLimit } from '../../../../lib/request-body';
import { isSameOriginRequest } from '../../../../lib/request-origin';
import { createSupabaseServerClient } from '../../../../lib/supabase/server';

const MAX_CHECKOUT_BODY_BYTES = 16 * 1024;

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'CROSS_ORIGIN_FORBIDDEN' }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  }

  const bodyResult = await readJsonBodyWithLimit(request, MAX_CHECKOUT_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.reason === 'too_large' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON' },
      { status: bodyResult.reason === 'too_large' ? 413 : 400 },
    );
  }

  const body = bodyResult.value;
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: 'INVALID_CHECKOUT_REQUEST' }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  const workspaceId = typeof record.workspaceId === 'string' ? record.workspaceId.trim() : '';
  const planTier = record.planTier;
  if (!isUuid(workspaceId) || !isPaidPlanTier(planTier)) {
    return NextResponse.json({ error: 'INVALID_CHECKOUT_REQUEST' }, { status: 400 });
  }

  const { data: workspace, error: workspaceError } = await supabase
    .from('workspaces')
    .select('id')
    .eq('id', workspaceId)
    .eq('owner_id', user.id)
    .maybeSingle();
  if (workspaceError || !workspace) {
    return NextResponse.json({ error: 'WORKSPACE_NOT_FOUND' }, { status: 404 });
  }

  const config = getStripeConfig();
  if (!config || !config.priceIds[planTier]) {
    return NextResponse.json({ error: 'BILLING_PROVIDER_NOT_CONFIGURED' }, { status: 503 });
  }

  try {
    const origin = request.nextUrl.origin;
    const session = await createStripeCheckoutSession({
      config,
      workspaceId,
      planTier,
      customerEmail: user.email ?? null,
      successUrl: `${origin}/settings/plan?billing=success`,
      cancelUrl: `${origin}/settings/plan?billing=cancel`,
    });
    return NextResponse.json(
      { url: session.url },
      { headers: { 'cache-control': 'no-store' } },
    );
  } catch (error) {
    if (error instanceof StripeBillingError) {
      return NextResponse.json(
        { error: error.code.startsWith('STRIPE_PRICE') ? 'BILLING_PROVIDER_NOT_CONFIGURED' : 'CHECKOUT_FAILED' },
        { status: error.code.startsWith('STRIPE_PRICE') ? 503 : 502 },
      );
    }
    return NextResponse.json({ error: 'CHECKOUT_FAILED' }, { status: 502 });
  }
}

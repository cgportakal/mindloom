import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  isPaidPlanTier,
  isPlanTier,
  planMonthlyAiCreditUsd,
  type PaidPlanTier,
  type PlanTier,
} from '@mindloom/shared';

export type BillingSubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'unpaid';

export interface StripeConfig {
  secretKey: string;
  webhookSecret: string | null;
  priceIds: Partial<Record<PaidPlanTier, string>>;
}

export interface StripeSignatureOptions {
  nowSeconds?: number;
  toleranceSeconds?: number;
}

export interface StripeEntitlementUpdate {
  eventId: string;
  eventType: string;
  workspaceId: string;
  subscriptionId: string;
  customerId: string | null;
  priceId: string | null;
  planTier: PlanTier;
  status: BillingSubscriptionStatus;
  monthlyAiCreditLimitUsd: number;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

const SUBSCRIPTION_STATUSES = new Set<BillingSubscriptionStatus>([
  'active',
  'trialing',
  'past_due',
  'canceled',
  'incomplete',
  'unpaid',
]);

export class StripeBillingError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'StripeBillingError';
  }
}

export function getStripeConfig(env: Record<string, string | undefined> = process.env): StripeConfig | null {
  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    return null;
  }

  const priceIds: Partial<Record<PaidPlanTier, string>> = {};
  const personal = env.STRIPE_PRICE_PERSONAL_PRO?.trim();
  const team = env.STRIPE_PRICE_TEAM_STUDIO?.trim();
  if (personal) priceIds.personal_pro = personal;
  if (team) priceIds.team_studio = team;

  return {
    secretKey,
    webhookSecret: env.STRIPE_WEBHOOK_SECRET?.trim() || null,
    priceIds,
  };
}

export function isStripeCheckoutConfigured(env: Record<string, string | undefined> = process.env): boolean {
  const config = getStripeConfig(env);
  return Boolean(config?.priceIds.personal_pro && config?.priceIds.team_studio);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function asMetadata(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

export function verifyStripeSignature(
  payload: string,
  signatureHeader: string | null,
  secret: string,
  options: StripeSignatureOptions = {},
): boolean {
  if (!signatureHeader || !secret) {
    return false;
  }

  let timestamp: number | null = null;
  const signatures: string[] = [];
  for (const part of signatureHeader.split(',')) {
    const [key, value] = part.trim().split('=', 2);
    if (key === 't') {
      const parsed = Number(value);
      timestamp = Number.isFinite(parsed) ? parsed : null;
    } else if (key === 'v1' && value) {
      signatures.push(value);
    }
  }

  if (timestamp === null || signatures.length === 0) {
    return false;
  }

  const nowSeconds = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  const toleranceSeconds = options.toleranceSeconds ?? 300;
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    return false;
  }

  const expected = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  return signatures.some((signature) => {
    const actual = Buffer.from(signature, 'utf8');
    return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
  });
}

export async function createStripeCheckoutSession({
  config,
  workspaceId,
  planTier,
  customerEmail,
  successUrl,
  cancelUrl,
  fetchImpl = fetch,
  timeoutMs = 15_000,
}: {
  config: StripeConfig;
  workspaceId: string;
  planTier: PaidPlanTier;
  customerEmail?: string | null;
  successUrl: string;
  cancelUrl: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<{ id: string; url: string }> {
  const priceId = config.priceIds[planTier];
  if (!config.secretKey) {
    throw new StripeBillingError('BILLING_PROVIDER_NOT_CONFIGURED');
  }
  if (!priceId) {
    throw new StripeBillingError('STRIPE_PRICE_NOT_CONFIGURED');
  }

  const params = new URLSearchParams();
  params.set('mode', 'subscription');
  params.set('success_url', successUrl);
  params.set('cancel_url', cancelUrl);
  params.set('client_reference_id', workspaceId);
  params.set('metadata[workspace_id]', workspaceId);
  params.set('metadata[plan_tier]', planTier);
  params.set('subscription_data[metadata][workspace_id]', workspaceId);
  params.set('subscription_data[metadata][plan_tier]', planTier);
  params.set('line_items[0][price]', priceId);
  params.set('line_items[0][quantity]', '1');
  if (customerEmail?.trim()) {
    params.set('customer_email', customerEmail.trim());
  }

  let response: Response;
  try {
    response = await fetchImpl('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.secretKey}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: params,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new StripeBillingError(
      error instanceof Error && error.name === 'TimeoutError'
        ? 'STRIPE_CHECKOUT_TIMEOUT'
        : 'STRIPE_CHECKOUT_NETWORK_FAILED',
    );
  }

  if (!response.ok) {
    throw new StripeBillingError(`STRIPE_CHECKOUT_FAILED_${response.status}`);
  }

  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  const id = stringValue(payload?.id);
  const url = stringValue(payload?.url);
  if (!id || !url) {
    throw new StripeBillingError('STRIPE_CHECKOUT_INVALID_RESPONSE');
  }
  return { id, url };
}

function priceIdToPlan(config: StripeConfig, priceId: string | null): PlanTier | null {
  if (!priceId) {
    return null;
  }
  for (const [tier, configuredPriceId] of Object.entries(config.priceIds)) {
    if (configuredPriceId === priceId && isPlanTier(tier)) {
      return tier;
    }
  }
  return null;
}

function toIsoDate(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(value * 1000).toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
  }
  return null;
}

function statusFromStripe(value: unknown): BillingSubscriptionStatus {
  return typeof value === 'string' && SUBSCRIPTION_STATUSES.has(value as BillingSubscriptionStatus)
    ? (value as BillingSubscriptionStatus)
    : 'incomplete';
}

export function mapStripeEventToEntitlement(
  event: unknown,
  config: StripeConfig,
): StripeEntitlementUpdate | null {
  if (!isRecord(event)) {
    return null;
  }
  const eventId = stringValue(event.id);
  const eventType = stringValue(event.type);
  const data = isRecord(event.data) ? event.data : null;
  const object = data && isRecord(data.object) ? data.object : null;
  if (!eventId || !eventType || !object) {
    return null;
  }

  if (eventType === 'checkout.session.completed') {
    const metadata = asMetadata(object.metadata);
    const workspaceId = stringValue(object.client_reference_id) ?? stringValue(metadata.workspace_id);
    const planTier = stringValue(metadata.plan_tier);
    const subscriptionId = stringValue(object.subscription);
    if (!workspaceId || !subscriptionId || !isPaidPlanTier(planTier)) {
      return null;
    }
    return {
      eventId,
      eventType,
      workspaceId,
      subscriptionId,
      customerId: stringValue(object.customer),
      priceId: null,
      planTier,
      status: 'active',
      monthlyAiCreditLimitUsd: planMonthlyAiCreditUsd(planTier),
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    };
  }

  if (
    eventType !== 'customer.subscription.created' &&
    eventType !== 'customer.subscription.updated' &&
    eventType !== 'customer.subscription.deleted'
  ) {
    return null;
  }

  const metadata = asMetadata(object.metadata);
  const workspaceId = stringValue(metadata.workspace_id);
  const subscriptionId = stringValue(object.id);
  if (!workspaceId || !subscriptionId) {
    return null;
  }

  const deleted = eventType === 'customer.subscription.deleted';
  const itemsContainer = isRecord(object.items) ? object.items : null;
  const items = itemsContainer && Array.isArray(itemsContainer.data) ? itemsContainer.data : [];
  const firstItem = items.length > 0 && isRecord(items[0]) ? items[0] : null;
  const price = firstItem && isRecord(firstItem.price) ? firstItem.price : null;
  const priceId = stringValue(price?.id);
  const metadataTier = stringValue(metadata.plan_tier);
  const planTier: PlanTier = deleted
    ? 'free_byok'
    : isPaidPlanTier(metadataTier)
      ? metadataTier
      : (priceIdToPlan(config, priceId) ?? 'free_byok');

  return {
    eventId,
    eventType,
    workspaceId,
    subscriptionId,
    customerId: stringValue(object.customer),
    priceId,
    planTier,
    status: deleted ? 'canceled' : statusFromStripe(object.status),
    monthlyAiCreditLimitUsd: planMonthlyAiCreditUsd(planTier),
    currentPeriodEnd: toIsoDate(object.current_period_end),
    cancelAtPeriodEnd: Boolean(object.cancel_at_period_end),
  };
}

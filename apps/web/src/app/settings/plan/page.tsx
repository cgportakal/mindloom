import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  getMessages,
  isLocale,
  isPaidPlanTier,
  parsePlanTier,
  PLAN_DEFINITIONS,
  PLAN_TIERS,
  type Messages,
  type PlanTier,
} from '@mindloom/shared';
import { PlanCheckoutButton } from '../../../components/plan-checkout-button';
import { isStripeCheckoutConfigured } from '../../../lib/billing/stripe';
import { createSupabaseServerClient } from '../../../lib/supabase/server';
import { unwrapSupabaseResult } from '../../../lib/supabase/query';

export const dynamic = 'force-dynamic';

function planName(tier: PlanTier, messages: Messages): string {
  switch (tier) {
    case 'free_byok':
      return messages.planFreeByokName;
    case 'personal_pro':
      return messages.planPersonalProName;
    case 'team_studio':
      return messages.planTeamStudioName;
  }
}

function planDescription(tier: PlanTier, messages: Messages): string {
  switch (tier) {
    case 'free_byok':
      return messages.planFreeByokDescription;
    case 'personal_pro':
      return messages.planPersonalProDescription;
    case 'team_studio':
      return messages.planTeamStudioDescription;
  }
}

export default async function PlanSettingsPage() {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('mindloom_locale')?.value;
  const locale = isLocale(rawLocale) ? rawLocale : 'tr';
  const messages = getMessages(locale);

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect('/login');
  }

  const workspaceRow = await unwrapSupabaseResult(
    supabase
      .from('workspaces')
      .select('id, plan_tier, monthly_ai_credit_limit_usd, default_ai_enabled')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
    {
      source: 'web',
      action: 'settings.plan.workspace',
      route: '/settings/plan',
      routeType: 'page',
    },
  );
  const workspace = workspaceRow as {
    id: string;
    plan_tier: string;
    monthly_ai_credit_limit_usd: number;
    default_ai_enabled: boolean;
  } | null;
  const planTier = parsePlanTier(workspace?.plan_tier);
  const workspaceId = workspace?.id ?? '';

  const subscriptionRow = workspaceId
    ? await unwrapSupabaseResult(
        supabase
          .from('billing_subscriptions')
          .select('provider, status, current_period_end, cancel_at_period_end')
          .eq('workspace_id', workspaceId)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        {
          source: 'web',
          action: 'settings.plan.subscription',
          route: '/settings/plan',
          routeType: 'page',
        },
      )
    : null;
  const subscription = subscriptionRow as {
    provider: string;
    status: string;
    current_period_end: string | null;
    cancel_at_period_end: boolean;
  } | null;
  const checkoutConfigured = isStripeCheckoutConfigured();
  const dateLocale = locale === 'tr' ? 'tr-TR' : 'en-US';
  const currencyLocale = locale === 'tr' ? 'tr-TR' : 'en-US';

  return (
    <main className="app-shell wide">
      <header className="topbar">
        <div>
          <div className="brand">{messages.appName}</div>
          <div className="status">{messages.planTitle}</div>
        </div>
        <nav className="topbar-nav">
          <Link className="status" href="/">
            {messages.planBack}
          </Link>
        </nav>
      </header>

      <section className="panel">
        <div className="panel-heading">
          <h1 className="panel-title">{messages.planTitle}</h1>
          <span className="status">{messages.planCurrentPlan}: {planName(planTier, messages)}</span>
        </div>
        <p className="status">{messages.planSubtitle}</p>

        {subscription ? (
          <div className="plan-subscription">
            <span className="status">
              {messages.planSubscriptionStatus}: {subscription.status}
            </span>
            <span className="status">
              {messages.planProvider}: {subscription.provider}
            </span>
            {subscription.current_period_end ? (
              <span className="status">
                {messages.planRenewsAt}:{' '}
                {new Date(subscription.current_period_end).toLocaleDateString(dateLocale)}
              </span>
            ) : null}
            {subscription.cancel_at_period_end ? (
              <span className="status">{messages.planCancelAtPeriodEnd}</span>
            ) : null}
          </div>
        ) : null}

        <div className="plan-grid">
          {PLAN_TIERS.map((tier) => {
            const plan = PLAN_DEFINITIONS[tier];
            const current = tier === planTier;
            const formattedPrice = new Intl.NumberFormat(currencyLocale, {
              style: 'currency',
              currency: 'USD',
              maximumFractionDigits: plan.priceMonthlyUsd % 1 === 0 ? 0 : 2,
            }).format(plan.priceMonthlyUsd);
            return (
              <article
                key={tier}
                className={`plan-card${current ? ' plan-card-current' : ''}`}
              >
                <div className="plan-card-heading">
                  <h2>{planName(tier, messages)}</h2>
                  {current ? <span className="plan-badge">{messages.planCurrentBadge}</span> : null}
                </div>
                <p className="status">{planDescription(tier, messages)}</p>
                <div className="plan-price">
                  {formattedPrice} <span className="status">/ {messages.planPerMonth}</span>
                </div>
                <ul className="plan-features">
                  <li>
                    {messages.planMonthlyAiCredit}: ${plan.monthlyAiCreditUsd}
                  </li>
                  <li>
                    {messages.planDailyAiLimit}: {plan.dailyAiLimit}
                  </li>
                  {plan.byokOnly ? <li>{messages.planByokOnly}</li> : null}
                </ul>
                {current ? null : isPaidPlanTier(tier) ? (
                  checkoutConfigured && workspaceId ? (
                    <PlanCheckoutButton
                      workspaceId={workspaceId}
                      planTier={tier}
                      label={messages.planUpgrade}
                      redirectingLabel={messages.planRedirecting}
                      errorLabel={messages.planCheckoutFailed}
                    />
                  ) : (
                    <p className="status">{messages.planCheckoutUnavailable}</p>
                  )
                ) : null}
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}

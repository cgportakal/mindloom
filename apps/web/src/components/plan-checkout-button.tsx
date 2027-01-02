'use client';

import { useState } from 'react';
import type { PaidPlanTier } from '@mindloom/shared';
import { LiveStatus } from './live-status';

export function PlanCheckoutButton({
  workspaceId,
  planTier,
  label,
  redirectingLabel,
  errorLabel,
}: {
  workspaceId: string;
  planTier: PaidPlanTier;
  label: string;
  redirectingLabel: string;
  errorLabel: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout() {
    if (pending) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ workspaceId, planTier }),
      });
      const payload = (await response.json().catch(() => null)) as { url?: unknown } | null;
      if (!response.ok || typeof payload?.url !== 'string') {
        setError(errorLabel);
        setPending(false);
        return;
      }
      window.location.assign(payload.url);
    } catch {
      setError(errorLabel);
      setPending(false);
    }
  }

  return (
    <div className="plan-checkout">
      <button
        type="button"
        className="button"
        disabled={pending}
        onClick={() => void startCheckout()}
      >
        {pending ? redirectingLabel : label}
      </button>
      <LiveStatus message={error} tone="error" />
    </div>
  );
}

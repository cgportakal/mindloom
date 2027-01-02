-- ============================================================================
-- Migration: 20270103000000_billing_subscriptions.sql
-- Açıklama : P2-1 F4d — abonelik/ödeme olayları ve workspace entitlement akışı.
--            İstemci yalnızca kendi workspace abonelik/olay kayıtlarını okuyabilir;
--            yazma yalnızca service_role tarafından server-side RPC ile yapılır.
-- ============================================================================

create table public.billing_subscriptions (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider text not null check (provider in ('stripe', 'iyzico')),
  provider_subscription_id text not null,
  provider_customer_id text,
  provider_price_id text,
  plan_tier text not null check (plan_tier in ('free_byok', 'personal_pro', 'team_studio')),
  status text not null check (status in ('active', 'trialing', 'past_due', 'canceled', 'incomplete', 'unpaid')),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_subscription_id)
);

create index billing_subscriptions_workspace_id_idx
  on public.billing_subscriptions (workspace_id);
create index billing_subscriptions_provider_customer_idx
  on public.billing_subscriptions (provider, provider_customer_id);

create table public.billing_events (
  id uuid primary key default public.uuid_generate_v7(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider text not null check (provider in ('stripe', 'iyzico')),
  event_id text not null,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz not null default now(),
  unique (provider, event_id)
);

create index billing_events_workspace_id_idx on public.billing_events (workspace_id);
create index billing_events_payload_gin_idx on public.billing_events using gin (payload jsonb_path_ops);

alter table public.billing_subscriptions enable row level security;
alter table public.billing_events enable row level security;

create policy "billing_subscriptions_select_member" on public.billing_subscriptions
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy "billing_events_select_member" on public.billing_events
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

revoke all on public.billing_subscriptions from anon, authenticated;
grant select on public.billing_subscriptions to authenticated;
grant select, insert, update, delete on public.billing_subscriptions to service_role;

revoke all on public.billing_events from anon, authenticated;
grant select on public.billing_events to authenticated;
grant select, insert, update, delete on public.billing_events to service_role;

grant update (plan_tier, monthly_ai_credit_limit_usd) on public.workspaces to service_role;

create or replace function public.apply_billing_subscription(
  p_provider text,
  p_event_id text,
  p_event_type text,
  p_workspace_id uuid,
  p_provider_subscription_id text,
  p_provider_customer_id text,
  p_provider_price_id text,
  p_plan_tier text,
  p_status text,
  p_monthly_ai_credit_limit_usd numeric,
  p_current_period_end timestamptz,
  p_cancel_at_period_end boolean,
  p_payload jsonb default '{}'::jsonb
)
returns boolean
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_event_id uuid;
begin
  insert into public.billing_events (workspace_id, provider, event_id, event_type, payload)
  values (p_workspace_id, p_provider, p_event_id, p_event_type, coalesce(p_payload, '{}'::jsonb))
  on conflict (provider, event_id) do nothing
  returning id into v_event_id;

  if v_event_id is null then
    return false;
  end if;

  insert into public.billing_subscriptions (
    workspace_id,
    provider,
    provider_subscription_id,
    provider_customer_id,
    provider_price_id,
    plan_tier,
    status,
    current_period_end,
    cancel_at_period_end,
    updated_at
  )
  values (
    p_workspace_id,
    p_provider,
    p_provider_subscription_id,
    p_provider_customer_id,
    p_provider_price_id,
    p_plan_tier,
    p_status,
    p_current_period_end,
    coalesce(p_cancel_at_period_end, false),
    now()
  )
  on conflict (provider, provider_subscription_id) do update
  set
    workspace_id = excluded.workspace_id,
    provider_customer_id = excluded.provider_customer_id,
    provider_price_id = excluded.provider_price_id,
    plan_tier = excluded.plan_tier,
    status = excluded.status,
    current_period_end = excluded.current_period_end,
    cancel_at_period_end = excluded.cancel_at_period_end,
    updated_at = now();

  update public.workspaces
  set
    plan_tier = p_plan_tier,
    monthly_ai_credit_limit_usd = p_monthly_ai_credit_limit_usd
  where id = p_workspace_id;

  return true;
end;
$$;

revoke all on function public.apply_billing_subscription(text, text, text, uuid, text, text, text, text, text, numeric, timestamptz, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.apply_billing_subscription(text, text, text, uuid, text, text, text, text, text, numeric, timestamptz, boolean, jsonb) to service_role;

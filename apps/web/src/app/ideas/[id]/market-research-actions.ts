'use server';

import {
  AiGatewayError,
  runMarketResearch,
  type EnrichmentProvider,
  type MarketPlaceEvidence,
  type MarketWebEvidence,
} from '@mindloom/ai';
import type { Locale } from '@mindloom/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { resolveEnrichmentProvider } from '../../../lib/ai-provider';
import { resolveEnrichmentProviderForUser } from '../../../lib/ai-provider-resolve';
import { getAiQuotaError } from '../../../lib/ai-quota';
import { isUuid } from '../../../lib/ideas';
import {
  buildMarketResearchAnalysisRow,
  validateMarketResearchInput,
  type MarketResearchView,
} from '../../../lib/market-research';
import type {
  MarketResearchActionInput,
  MarketResearchActionState,
  MarketResearchErrorCode,
} from '../../../lib/market-research-action-types';
import {
  MarketResearchToolError,
  resolveMarketResearchToolProvider,
  type MarketResearchToolProvider,
} from '../../../lib/market-research-tools';
import {
  buildTimelineCoachText,
  type SocraticTimelineRevisionRow,
  type SocraticTimelineTextRow,
} from '../../../lib/socratic';
import { createSupabaseAdminClient } from '../../../lib/supabase/admin';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

interface ResearchNodeRow {
  id: string;
  workspace_id: string;
  title: string;
  current_content_md: string;
  active_branch_id: string | null;
  allow_ai_processing: boolean;
  is_vault: boolean;
}

function isLocaleValue(value: unknown): value is Locale {
  return value === 'tr' || value === 'en';
}

function mapError(error: unknown): MarketResearchErrorCode {
  if (error instanceof AiGatewayError) {
    if (error.code === 'AI_INPUT_EMPTY') return 'EMPTY_CONTENT';
    if (error.code === 'AI_INPUT_TOO_LONG') return 'CONTENT_TOO_LONG';
    if (error.code === 'AI_PROVIDER_UNSUPPORTED') return 'AI_PROVIDER_NOT_CONFIGURED';
  }
  if (error instanceof Error && error.message === 'AI_PROCESSING_BLOCKED_BY_PRIVACY') {
    return 'AI_BLOCKED';
  }
  return 'AI_FAILED';
}

async function resolveResearchProvider(userId: string): Promise<EnrichmentProvider | null> {
  try {
    const admin = createSupabaseAdminClient();
    const provider = await resolveEnrichmentProviderForUser(admin, userId);
    if (provider) {
      return provider;
    }
  } catch {
    // Server-only admin key may be absent locally; fall back to env provider.
  }

  try {
    return resolveEnrichmentProvider();
  } catch {
    return null;
  }
}

async function loadResearchTimelineText(
  supabase: SupabaseClient,
  nodeId: string,
): Promise<string> {
  const [timelineResult, revisionResult] = await Promise.all([
    supabase
      .from('timeline_entries')
      .select('id, body_md, transcript_text, ocr_text, extracted_text')
      .eq('node_id', nodeId)
      .order('created_at', { ascending: false })
      .limit(120),
    supabase
      .from('timeline_entry_revisions')
      .select('timeline_entry_id, corrected_text, created_at')
      .eq('node_id', nodeId)
      .order('created_at', { ascending: false })
      .limit(200),
  ]);

  const rows =
    !timelineResult.error && Array.isArray(timelineResult.data)
      ? (timelineResult.data as SocraticTimelineTextRow[])
      : [];
  const revisions =
    !revisionResult.error && Array.isArray(revisionResult.data)
      ? (revisionResult.data as SocraticTimelineRevisionRow[])
      : [];

  return buildTimelineCoachText(rows, revisions);
}

export async function runMarketResearchAction(
  input: MarketResearchActionInput,
): Promise<MarketResearchActionState> {
  if (
    !input ||
    typeof input.ideaId !== 'string' ||
    !isUuid(input.ideaId) ||
    !isLocaleValue(input.locale)
  ) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const validation = validateMarketResearchInput(input);
  if (!validation.ok) {
    return { status: 'error', code: validation.code };
  }
  const query = validation.value;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: nodeData } = await supabase
    .from('mind_nodes')
    .select(
      'id, workspace_id, title, current_content_md, active_branch_id, allow_ai_processing, is_vault',
    )
    .eq('id', input.ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as ResearchNodeRow;
  if (node.is_vault || !node.allow_ai_processing) {
    return { status: 'error', code: 'AI_BLOCKED' };
  }

  const { data: workspaceData } = await supabase
    .from('workspaces')
    .select('default_currency')
    .eq('id', node.workspace_id)
    .maybeSingle();
  const workspaceCurrency =
    workspaceData && typeof (workspaceData as { default_currency?: unknown }).default_currency === 'string'
      ? (workspaceData as { default_currency: string }).default_currency.trim().toUpperCase()
      : '';
  const currencyCode =
    workspaceCurrency.length === 3
      ? workspaceCurrency
      : input.locale === 'tr'
        ? 'TRY'
        : 'USD';

  const quotaError = await getAiQuotaError(user.id);
  if (quotaError) {
    return { status: 'error', code: quotaError };
  }

  let tools: MarketResearchToolProvider;
  try {
    tools = resolveMarketResearchToolProvider();
  } catch (error) {
    if (
      error instanceof MarketResearchToolError &&
      error.code === 'MARKET_RESEARCH_NOT_CONFIGURED'
    ) {
      return { status: 'error', code: 'TOOL_NOT_CONFIGURED' };
    }
    return { status: 'error', code: 'TOOL_FAILED' };
  }

  let webEvidence: MarketWebEvidence[];
  let places: MarketPlaceEvidence[];
  try {
    [webEvidence, places] = await Promise.all([
      tools.searchWeb({
        query: `${query.category} ${query.location}`,
        location: query.location,
        category: query.category,
        locale: input.locale,
      }),
      tools.searchPlaces({
        location: query.location,
        category: query.category,
        radiusMeters: query.radiusMeters,
        locale: input.locale,
      }),
    ]);
  } catch {
    return { status: 'error', code: 'TOOL_FAILED' };
  }

  if (webEvidence.length === 0) {
    return { status: 'error', code: 'NO_EVIDENCE' };
  }

  const provider = await resolveResearchProvider(user.id);
  if (!provider) {
    return { status: 'error', code: 'AI_PROVIDER_NOT_CONFIGURED' };
  }

  const timelineText = await loadResearchTimelineText(supabase, node.id);

  let result: Awaited<ReturnType<typeof runMarketResearch>>;
  try {
    result = await runMarketResearch(
      {
        title: node.title,
        contentMd: node.current_content_md,
        timelineText,
        locationQuery: query.location,
        businessCategory: query.category,
        radiusMeters: query.radiusMeters,
        currencyCode,
        locale: input.locale,
        webEvidence,
        places,
        privacy: {
          allowAiProcessing: node.allow_ai_processing,
          isVault: node.is_vault,
        },
      },
      provider,
    );
  } catch (error) {
    return { status: 'error', code: mapError(error) };
  }

  const now = new Date().toISOString();
  const storedQuery = { ...query, currencyCode };
  const toolProvider = {
    web: tools.webProvider,
    places: tools.placesProvider,
    mode: tools.id,
  };
  const row = buildMarketResearchAnalysisRow({
    workspaceId: node.workspace_id,
    nodeId: node.id,
    branchId: node.active_branch_id,
    userId: user.id,
    result,
    query: storedQuery,
    toolProvider,
    at: now,
  });

  let analysisId: string;
  try {
    const admin = createSupabaseAdminClient();
    const { data: inserted, error: ledgerError } = await admin
      .from('ai_analyses')
      .insert(row)
      .select('id')
      .single();
    if (ledgerError || !inserted) {
      return { status: 'error', code: 'SAVE_FAILED' };
    }
    analysisId = (inserted as { id: string }).id;
  } catch {
    return { status: 'error', code: 'SAVE_FAILED' };
  }

  const usedStub = result.provider === 'stub' || tools.id === 'stub';
  const report: MarketResearchView = {
    id: analysisId,
    report: result.research,
    query: storedQuery,
    providerModel: result.model,
    estimatedCostUsd: result.estimatedCostUsd,
    usedStub,
    toolMode: tools.id,
    createdAt: now,
  };

  revalidatePath(`/ideas/${input.ideaId}`);

  return {
    status: 'success',
    report,
    provider: result.provider,
    model: result.model,
    estimatedCostUsd: result.estimatedCostUsd,
    usedStub,
  };
}

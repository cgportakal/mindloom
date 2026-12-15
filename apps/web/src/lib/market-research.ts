import {
  MarketResearchReportSchema,
  type MarketResearchReport,
  type MarketResearchResult,
} from '@mindloom/ai';

export const MAX_RESEARCH_LOCATION_LENGTH = 160;
export const MAX_RESEARCH_CATEGORY_LENGTH = 160;
export const MIN_RESEARCH_RADIUS_METERS = 100;
export const MAX_RESEARCH_RADIUS_METERS = 50_000;
export const DEFAULT_RESEARCH_RADIUS_METERS = 1_500;

export interface MarketResearchQuery {
  location: string;
  category: string;
  radiusMeters: number;
}

export interface StoredMarketResearchQuery extends MarketResearchQuery {
  currencyCode: string;
}

export type MarketResearchQueryValidation =
  | { ok: true; value: MarketResearchQuery }
  | { ok: false; code: 'INVALID_INPUT' };

export function validateMarketResearchInput(input: {
  location: unknown;
  category: unknown;
  radiusMeters: unknown;
}): MarketResearchQueryValidation {
  const location = typeof input.location === 'string' ? input.location.trim() : '';
  const category = typeof input.category === 'string' ? input.category.trim() : '';

  if (
    location.length < 2 ||
    location.length > MAX_RESEARCH_LOCATION_LENGTH ||
    category.length < 2 ||
    category.length > MAX_RESEARCH_CATEGORY_LENGTH
  ) {
    return { ok: false, code: 'INVALID_INPUT' };
  }

  const rawRadius =
    input.radiusMeters === null || input.radiusMeters === undefined || input.radiusMeters === ''
      ? DEFAULT_RESEARCH_RADIUS_METERS
      : Number(input.radiusMeters);
  if (
    !Number.isFinite(rawRadius) ||
    !Number.isInteger(rawRadius) ||
    rawRadius < MIN_RESEARCH_RADIUS_METERS ||
    rawRadius > MAX_RESEARCH_RADIUS_METERS
  ) {
    return { ok: false, code: 'INVALID_INPUT' };
  }

  return {
    ok: true,
    value: {
      location,
      category,
      radiusMeters: rawRadius,
    },
  };
}

export interface MarketResearchToolMeta {
  web: string;
  places: string;
  mode: 'stub' | 'live';
}

export interface MarketResearchAnalysisRow {
  workspace_id: string;
  node_id: string;
  branch_id: string | null;
  requested_by: string;
  analysis_type: 'location_market_research';
  status: 'completed';
  provider_model: string;
  billing_source: 'platform_credit' | 'user_byok';
  prompt_tokens: number;
  completion_tokens: number;
  estimated_cost_usd: number;
  result_markdown: string;
  result_structured: MarketResearchReport & {
    query: StoredMarketResearchQuery;
    tool_provider: MarketResearchToolMeta;
    generated_at: string;
  };
  citations: MarketResearchReport['citations'];
  completed_at: string;
}

export interface MarketResearchView {
  id: string;
  report: MarketResearchReport;
  query: StoredMarketResearchQuery;
  providerModel: string;
  estimatedCostUsd: number | null;
  usedStub: boolean;
  toolMode: 'stub' | 'live' | null;
  createdAt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function buildMarketResearchMarkdown(
  report: MarketResearchReport,
  query: StoredMarketResearchQuery,
): string {
  const lines = [
    `# Bölge ve Pazar Araştırması — ${query.location} / ${query.category}`,
    '',
    report.executiveVerdict.summary,
    '',
    `- Rekabet skoru: ${report.executiveVerdict.competitionScore}/10`,
    `- Rakip yoğunluğu: ${report.localCompetitionSummary.density}`,
    '',
    '## Fırsat boşlukları',
    ...report.localCompetitionSummary.opportunityGaps.map((gap) => `- ${gap}`),
    '',
    '## Talep trendleri',
    ...report.localCompetitionSummary.demandTrends.map((trend) => `- ${trend}`),
    '',
    '## Tahmini sermaye aralığı',
    `${report.estimatedCapitalBreakdown.minAmount}–${report.estimatedCapitalBreakdown.maxAmount} ${report.estimatedCapitalBreakdown.currency}`,
    ...report.estimatedCapitalBreakdown.items.map(
      (item) => `- ${item.category}: ${item.range}${item.note ? ` — ${item.note}` : ''}`,
    ),
    '',
    '## Mevzuat ve operasyon notları',
    ...report.regulatoryAndOperationalNotes.map((note) => `- ${note}`),
    '',
    '## Kaynaklar',
    ...report.citations.map((citation) => `- [${citation.title}](${citation.url})`),
  ];

  return lines.join('\n');
}

export function buildMarketResearchAnalysisRow(params: {
  workspaceId: string;
  nodeId: string;
  branchId: string | null;
  userId: string;
  result: MarketResearchResult;
  query: StoredMarketResearchQuery;
  toolProvider: MarketResearchToolMeta;
  at?: string;
}): MarketResearchAnalysisRow {
  const { workspaceId, nodeId, branchId, userId, result, query, toolProvider } = params;
  const generatedAt = params.at ?? new Date().toISOString();
  const report = result.research;

  return {
    workspace_id: workspaceId,
    node_id: nodeId,
    branch_id: branchId,
    requested_by: userId,
    analysis_type: 'location_market_research',
    status: 'completed',
    provider_model: result.model,
    billing_source: result.billingSource,
    prompt_tokens: result.usage.promptTokens,
    completion_tokens: result.usage.completionTokens,
    estimated_cost_usd: result.estimatedCostUsd ?? 0,
    result_markdown: buildMarketResearchMarkdown(report, query),
    result_structured: {
      ...report,
      query,
      tool_provider: toolProvider,
      generated_at: generatedAt,
    },
    citations: report.citations,
    completed_at: generatedAt,
  };
}

export function parseStoredMarketResearchRow(row: unknown): MarketResearchView | null {
  if (
    !isRecord(row) ||
    typeof row.id !== 'string' ||
    typeof row.created_at !== 'string' ||
    !isRecord(row.result_structured)
  ) {
    return null;
  }

  const structured = row.result_structured;
  const parsedReport = MarketResearchReportSchema.safeParse(structured);
  if (!parsedReport.success) {
    return null;
  }

  const rawQuery = isRecord(structured.query) ? structured.query : {};
  const location = typeof rawQuery.location === 'string' ? rawQuery.location.trim() : '';
  const category = typeof rawQuery.category === 'string' ? rawQuery.category.trim() : '';
  const radius =
    typeof rawQuery.radiusMeters === 'number' && Number.isFinite(rawQuery.radiusMeters)
      ? Math.round(rawQuery.radiusMeters)
      : DEFAULT_RESEARCH_RADIUS_METERS;
  const currency =
    typeof rawQuery.currencyCode === 'string' && rawQuery.currencyCode.trim().length === 3
      ? rawQuery.currencyCode.trim().toUpperCase()
      : parsedReport.data.estimatedCapitalBreakdown.currency;

  if (!location || !category) {
    return null;
  }

  const toolProvider = isRecord(structured.tool_provider) ? structured.tool_provider : {};
  const toolMode = toolProvider.mode === 'live' ? 'live' : toolProvider.mode === 'stub' ? 'stub' : null;
  const webProvider = typeof toolProvider.web === 'string' ? toolProvider.web : '';
  const placesProvider = typeof toolProvider.places === 'string' ? toolProvider.places : '';

  const providerModel = typeof row.provider_model === 'string' ? row.provider_model : '';
  const rawCost = row.estimated_cost_usd;
  const estimatedCostUsd =
    typeof rawCost === 'number' && Number.isFinite(rawCost)
      ? rawCost
      : typeof rawCost === 'string' && rawCost.trim() && Number.isFinite(Number(rawCost))
        ? Number(rawCost)
        : null;

  return {
    id: row.id,
    report: parsedReport.data,
    query: {
      location,
      category,
      radiusMeters: radius,
      currencyCode: currency,
    },
    providerModel,
    estimatedCostUsd,
    usedStub:
      providerModel === 'stub-deterministic' ||
      toolMode === 'stub' ||
      webProvider === 'stub' ||
      placesProvider === 'stub',
    toolMode,
    createdAt: row.created_at,
  };
}

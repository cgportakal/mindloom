import {
  AdvisoryBoardReportSchema,
  type AdvisoryBoardReport,
  type AdvisoryBoardResult,
} from '@mindloom/ai';

export interface AdvisoryBoardAnalysisRow {
  workspace_id: string;
  node_id: string;
  branch_id: string | null;
  requested_by: string;
  analysis_type: 'advisory_board_swot';
  status: 'completed';
  provider_model: string;
  billing_source: 'platform_credit' | 'user_byok';
  prompt_tokens: number;
  completion_tokens: number;
  estimated_cost_usd: number;
  result_markdown: string;
  result_structured: AdvisoryBoardReport & {
    research_analysis_id: string | null;
    currency_code: string;
    generated_at: string;
  };
  completed_at: string;
}

export interface AdvisoryBoardView {
  id: string;
  report: AdvisoryBoardReport;
  providerModel: string;
  estimatedCostUsd: number | null;
  usedStub: boolean;
  researchAnalysisId: string | null;
  currencyCode: string;
  createdAt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function buildAdvisoryBoardMarkdown(report: AdvisoryBoardReport): string {
  const lines: string[] = [
    '# Sanal Danışma Kurulu Raporu',
    '',
    report.executiveSummary,
    '',
    '## Uzman görüşleri',
  ];

  for (const review of report.personaReviews) {
    lines.push(`### ${review.persona} — ${review.headline}`);
    lines.push(review.assessment);
    lines.push(`Sorular: ${review.keyQuestions.join(' | ')}`);
    lines.push(`Öneriler: ${review.recommendations.join(' | ')}`);
    lines.push('');
  }

  lines.push('## SWOT');
  lines.push(`- Güçlü yönler: ${report.swot.strengths.join(' | ')}`);
  lines.push(`- Zayıf yönler: ${report.swot.weaknesses.join(' | ')}`);
  lines.push(`- Fırsatlar: ${report.swot.opportunities.join(' | ')}`);
  lines.push(`- Tehditler: ${report.swot.threats.join(' | ')}`);
  lines.push('');
  lines.push('## Yalın Kanvas');
  lines.push(`- Problem: ${report.leanCanvas.problem}`);
  lines.push(`- Müşteri segmentleri: ${report.leanCanvas.customerSegments}`);
  lines.push(`- Tek değer önerisi: ${report.leanCanvas.uniqueValueProposition}`);
  lines.push(`- Çözüm: ${report.leanCanvas.solution}`);
  lines.push(`- Kanallar: ${report.leanCanvas.channels}`);
  lines.push(`- Gelir akışları: ${report.leanCanvas.revenueStreams}`);
  lines.push(`- Maliyet yapısı: ${report.leanCanvas.costStructure}`);
  lines.push(`- Temel metrikler: ${report.leanCanvas.keyMetrics}`);
  lines.push(`- Haksız avantaj: ${report.leanCanvas.unfairAdvantage}`);
  lines.push('');
  lines.push('## Riskler ve pivotlar');
  for (const item of report.riskPivots) {
    lines.push(`- Risk: ${item.risk}`);
    lines.push(`  - Önlem: ${item.mitigation}`);
    lines.push(`  - Pivot: ${item.pivot}`);
  }
  lines.push('');

  return lines.join('\n');
}

export function buildAdvisoryBoardAnalysisRow(params: {
  workspaceId: string;
  nodeId: string;
  branchId: string | null;
  userId: string;
  result: AdvisoryBoardResult;
  researchAnalysisId: string | null;
  currencyCode: string;
  at?: string;
}): AdvisoryBoardAnalysisRow {
  const {
    workspaceId,
    nodeId,
    branchId,
    userId,
    result,
    researchAnalysisId,
    currencyCode,
  } = params;
  const generatedAt = params.at ?? new Date().toISOString();

  return {
    workspace_id: workspaceId,
    node_id: nodeId,
    branch_id: branchId,
    requested_by: userId,
    analysis_type: 'advisory_board_swot',
    status: 'completed',
    provider_model: result.model,
    billing_source: result.billingSource,
    prompt_tokens: result.usage.promptTokens,
    completion_tokens: result.usage.completionTokens,
    estimated_cost_usd: result.estimatedCostUsd ?? 0,
    result_markdown: buildAdvisoryBoardMarkdown(result.report),
    result_structured: {
      ...result.report,
      research_analysis_id: researchAnalysisId,
      currency_code: currencyCode,
      generated_at: generatedAt,
    },
    completed_at: generatedAt,
  };
}

export function parseStoredAdvisoryBoardRow(row: unknown): AdvisoryBoardView | null {
  if (
    !isRecord(row) ||
    typeof row.id !== 'string' ||
    typeof row.created_at !== 'string' ||
    !isRecord(row.result_structured)
  ) {
    return null;
  }

  const structured = row.result_structured;
  const parsed = AdvisoryBoardReportSchema.safeParse(structured);
  if (!parsed.success) {
    return null;
  }

  const providerModel = typeof row.provider_model === 'string' ? row.provider_model : '';
  const rawCost = row.estimated_cost_usd;
  const estimatedCostUsd =
    typeof rawCost === 'number' && Number.isFinite(rawCost)
      ? rawCost
      : typeof rawCost === 'string' && rawCost.trim() && Number.isFinite(Number(rawCost))
        ? Number(rawCost)
        : null;

  const currencyCode =
    typeof structured.currency_code === 'string' && structured.currency_code.trim().length === 3
      ? structured.currency_code.trim().toUpperCase()
      : 'TRY';
  const researchAnalysisId =
    typeof structured.research_analysis_id === 'string'
      ? structured.research_analysis_id
      : null;

  return {
    id: row.id,
    report: parsed.data,
    providerModel,
    estimatedCostUsd,
    usedStub: providerModel === 'stub-deterministic',
    researchAnalysisId,
    currencyCode,
    createdAt: row.created_at,
  };
}

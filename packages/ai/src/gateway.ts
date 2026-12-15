import { estimateCostUsd } from './cost';
import { Layer1EnrichmentSchema } from './enrichment-schema';
import { assertAiAllowed } from './privacy';
import {
  ACTION_PLAN_SYSTEM_PROMPT,
  ADVISORY_BOARD_SYSTEM_PROMPT,
  DOCUMENT_SYNTHESIS_SYSTEM_PROMPT,
  MARKET_RESEARCH_SYSTEM_PROMPT,
  SOCRATIC_SYSTEM_PROMPT,
  buildActionPlanPrompt,
  buildAdvisoryBoardPrompt,
  buildDocumentSynthesisPrompt,
  buildMarketResearchPrompt,
  buildSocraticPrompt,
} from './prompts';
import {
  AdvisoryBoardReportSchema,
  type AdvisoryBoardReport,
} from './advisory-board-schema';
import { ActionPlanSchema, type ActionPlan } from './action-plan-schema';
import {
  MarketResearchReportSchema,
  type MarketPlaceEvidence,
  type MarketResearchReport,
  type MarketWebEvidence,
} from './market-research-schema';
import { SocraticCoachSchema, type SocraticCoach, type SocraticHistoryItem } from './socratic-schema';
import { DocumentSynthesisSchema, type DocumentSynthesis } from './synthesis-schema';
import type {
  AiLocale,
  DocumentSynthesisResult,
  EnrichmentInput,
  EnrichmentProvider,
  EnrichmentResult,
  ProviderCompletion,
} from './provider-types';

export const MAX_AI_INPUT_LENGTH = 50_000;

export class AiGatewayError extends Error {
  readonly code: string;
  readonly issues: unknown;

  constructor(code: string, issues?: unknown) {
    super(code);
    this.name = 'AiGatewayError';
    this.code = code;
    this.issues = issues;
  }
}

export async function enrichCapture(
  input: EnrichmentInput,
  provider: EnrichmentProvider,
): Promise<EnrichmentResult> {
  assertAiAllowed(input.privacy);

  const text = input.text.trim();
  if (!text) {
    throw new AiGatewayError('AI_INPUT_EMPTY');
  }
  if (text.length > MAX_AI_INPUT_LENGTH) {
    throw new AiGatewayError('AI_INPUT_TOO_LONG');
  }

  const completion = await provider.complete({ ...input, text });
  let parsed = Layer1EnrichmentSchema.safeParse(completion.raw);
  let usage = completion.usage;

  if (!parsed.success) {
    // Tek seferlik onarım denemesi: model yapılandırılmış şemayı tutturamadıysa
    // hataları kısa bir ipucuyla geri gönder. Yine geçersizse terminal hata.
    const repairHint = parsed.error.issues
      .slice(0, 12)
      .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
      .join('; ')
      .slice(0, 500);

    const repaired = await provider.complete({ ...input, text, repairHint });
    usage = {
      promptTokens: completion.usage.promptTokens + repaired.usage.promptTokens,
      completionTokens: completion.usage.completionTokens + repaired.usage.completionTokens,
    };
    parsed = Layer1EnrichmentSchema.safeParse(repaired.raw);

    if (!parsed.success) {
      throw new AiGatewayError('AI_OUTPUT_INVALID', parsed.error.issues);
    }
  }

  return {
    enrichment: parsed.data,
    provider: provider.id,
    model: provider.model,
    usage,
    estimatedCostUsd: estimateCostUsd(provider.model, usage),
    billingSource: provider.billingSource,
  };
}

export interface SocraticCoachInput {
  title?: string;
  contentMd: string;
  timelineText: string;
  history: SocraticHistoryItem[];
  locale: AiLocale;
  currencyCode?: string;
  privacy: {
    allowAiProcessing: boolean;
    isVault: boolean;
  };
}

export interface SocraticCoachResult {
  coach: SocraticCoach;
  provider: string;
  model: string;
  usage: { promptTokens: number; completionTokens: number };
  estimatedCostUsd: number | null;
  billingSource: 'platform_credit' | 'user_byok';
}

function repairHintFromIssues(issues: Array<{ path: PropertyKey[]; message: string }>): string {
  return issues
    .slice(0, 12)
    .map((issue) => `${issue.path.map(String).join('.') || 'root'}: ${issue.message}`)
    .join('; ')
    .slice(0, 500);
}

export async function coachSocraticSession(
  input: SocraticCoachInput,
  provider: EnrichmentProvider,
): Promise<SocraticCoachResult> {
  assertAiAllowed(input.privacy);

  if (!provider.completeStructured) {
    throw new AiGatewayError('AI_PROVIDER_UNSUPPORTED');
  }

  const combined = [input.title?.trim() ?? '', input.contentMd.trim(), input.timelineText.trim()]
    .filter((part) => part.length > 0)
    .join('\n\n');

  if (!combined) {
    throw new AiGatewayError('AI_INPUT_EMPTY');
  }
  if (combined.length > MAX_AI_INPUT_LENGTH) {
    throw new AiGatewayError('AI_INPUT_TOO_LONG');
  }

  const promptInput = {
    locale: input.locale,
    currencyCode: input.currencyCode,
    title: input.title,
    contentMd: input.contentMd,
    timelineText: input.timelineText,
    history: input.history,
  };
  const socraticContext = {
    content: [input.title?.trim() ?? '', input.contentMd, input.timelineText]
      .filter((part) => part.trim().length > 0)
      .join('\n'),
    history: input.history,
  };

  const completion: ProviderCompletion = await provider.completeStructured({
    system: SOCRATIC_SYSTEM_PROMPT,
    user: buildSocraticPrompt(promptInput),
    locale: input.locale,
    kind: 'socratic',
    socratic: socraticContext,
  });

  let parsed = SocraticCoachSchema.safeParse(completion.raw);
  let usage = completion.usage;

  if (!parsed.success) {
    const repairHint = repairHintFromIssues(parsed.error.issues);
    const repaired = await provider.completeStructured({
      system: SOCRATIC_SYSTEM_PROMPT,
      user: buildSocraticPrompt({ ...promptInput, repairHint }),
      locale: input.locale,
      kind: 'socratic',
      socratic: socraticContext,
    });
    usage = {
      promptTokens: completion.usage.promptTokens + repaired.usage.promptTokens,
      completionTokens: completion.usage.completionTokens + repaired.usage.completionTokens,
    };
    parsed = SocraticCoachSchema.safeParse(repaired.raw);

    if (!parsed.success) {
      throw new AiGatewayError('AI_OUTPUT_INVALID', parsed.error.issues);
    }
  }

  return {
    coach: parsed.data,
    provider: provider.id,
    model: provider.model,
    usage,
    estimatedCostUsd: estimateCostUsd(provider.model, usage),
    billingSource: provider.billingSource,
  };
}

export interface DocumentSynthesisInput {
  title?: string;
  currentContentMd: string;
  newTimelineText: string;
  locale: AiLocale;
  currencyCode?: string;
  privacy: {
    allowAiProcessing: boolean;
    isVault: boolean;
  };
}

export interface DocumentSynthesisGatewayResult extends DocumentSynthesisResult {
  synthesis: DocumentSynthesis;
}

export async function synthesizeLivingDocument(
  input: DocumentSynthesisInput,
  provider: EnrichmentProvider,
): Promise<DocumentSynthesisGatewayResult> {
  assertAiAllowed(input.privacy);

  if (!provider.completeStructured) {
    throw new AiGatewayError('AI_PROVIDER_UNSUPPORTED');
  }

  const combined = [input.title?.trim() ?? '', input.currentContentMd.trim(), input.newTimelineText.trim()]
    .filter((part) => part.length > 0)
    .join('\n\n');

  if (!combined) {
    throw new AiGatewayError('AI_INPUT_EMPTY');
  }
  if (combined.length > MAX_AI_INPUT_LENGTH) {
    throw new AiGatewayError('AI_INPUT_TOO_LONG');
  }

  const promptInput = {
    locale: input.locale,
    currencyCode: input.currencyCode,
    title: input.title,
    currentContentMd: input.currentContentMd,
    newTimelineText: input.newTimelineText,
  };
  const synthesisContext = {
    currentContent: input.currentContentMd,
    timelineText: input.newTimelineText,
  };

  const completion = await provider.completeStructured({
    system: DOCUMENT_SYNTHESIS_SYSTEM_PROMPT,
    user: buildDocumentSynthesisPrompt(promptInput),
    locale: input.locale,
    kind: 'document_synthesis',
    synthesis: synthesisContext,
  });

  let parsed = DocumentSynthesisSchema.safeParse(completion.raw);
  let usage = completion.usage;

  if (!parsed.success) {
    const repairHint = repairHintFromIssues(parsed.error.issues);
    const repaired = await provider.completeStructured({
      system: DOCUMENT_SYNTHESIS_SYSTEM_PROMPT,
      user: buildDocumentSynthesisPrompt({ ...promptInput, repairHint }),
      locale: input.locale,
      kind: 'document_synthesis',
      synthesis: synthesisContext,
    });
    usage = {
      promptTokens: completion.usage.promptTokens + repaired.usage.promptTokens,
      completionTokens: completion.usage.completionTokens + repaired.usage.completionTokens,
    };
    parsed = DocumentSynthesisSchema.safeParse(repaired.raw);

    if (!parsed.success) {
      throw new AiGatewayError('AI_OUTPUT_INVALID', parsed.error.issues);
    }
  }

  return {
    synthesis: parsed.data,
    provider: provider.id,
    model: provider.model,
    usage,
    estimatedCostUsd: estimateCostUsd(provider.model, usage),
    billingSource: provider.billingSource,
  };
}

export interface MarketResearchInput {
  title?: string;
  contentMd: string;
  timelineText: string;
  locationQuery: string;
  businessCategory: string;
  radiusMeters?: number;
  currencyCode?: string;
  locale: AiLocale;
  webEvidence: MarketWebEvidence[];
  places: MarketPlaceEvidence[];
  privacy: {
    allowAiProcessing: boolean;
    isVault: boolean;
  };
}

export interface MarketResearchGatewayResult {
  research: MarketResearchReport;
  provider: string;
  model: string;
  usage: { promptTokens: number; completionTokens: number };
  estimatedCostUsd: number | null;
  billingSource: 'platform_credit' | 'user_byok';
}

function normalizeEvidenceUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

function sanitizeResearchCitations(
  report: MarketResearchReport,
  evidence: MarketWebEvidence[],
): MarketResearchReport {
  const evidenceByUrl = new Map<string, { title: string; url: string }>();
  for (const item of evidence) {
    const normalized = normalizeEvidenceUrl(item.url);
    if (!normalized || evidenceByUrl.has(normalized)) {
      continue;
    }
    evidenceByUrl.set(normalized, {
      title: item.title.trim().slice(0, 300) || normalized,
      url: normalized,
    });
  }

  if (evidenceByUrl.size === 0) {
    return report;
  }

  const citations: Array<{ title: string; url: string }> = [];
  const seen = new Set<string>();
  for (const citation of report.citations) {
    const normalized = normalizeEvidenceUrl(citation.url);
    if (!normalized || !evidenceByUrl.has(normalized) || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    citations.push({ title: citation.title, url: normalized });
  }

  for (const item of evidenceByUrl.values()) {
    if (citations.length >= 5) {
      break;
    }
    if (seen.has(item.url)) {
      continue;
    }
    seen.add(item.url);
    citations.push(item);
  }

  return { ...report, citations: citations.slice(0, 10) };
}

export async function runMarketResearch(
  input: MarketResearchInput,
  provider: EnrichmentProvider,
): Promise<MarketResearchGatewayResult> {
  assertAiAllowed(input.privacy);

  if (!provider.completeStructured) {
    throw new AiGatewayError('AI_PROVIDER_UNSUPPORTED');
  }

  const locationQuery = input.locationQuery.trim();
  const businessCategory = input.businessCategory.trim();
  if (!locationQuery || !businessCategory) {
    throw new AiGatewayError('AI_INPUT_EMPTY');
  }

  const promptInput = {
    locale: input.locale,
    currencyCode: input.currencyCode,
    title: input.title,
    contentMd: input.contentMd,
    timelineText: input.timelineText,
    locationQuery,
    businessCategory,
    radiusMeters: input.radiusMeters,
    webEvidence: input.webEvidence,
    places: input.places,
  };
  const baseUserPrompt = buildMarketResearchPrompt(promptInput);
  if (baseUserPrompt.length > MAX_AI_INPUT_LENGTH) {
    throw new AiGatewayError('AI_INPUT_TOO_LONG');
  }

  const currencyCode =
    input.currencyCode?.trim() || (input.locale === 'tr' ? 'TRY' : 'USD');
  const researchContext = {
    title: input.title?.trim() ?? '',
    locationQuery,
    businessCategory,
    currencyCode,
    webEvidence: input.webEvidence,
    places: input.places,
  };

  const completion = await provider.completeStructured({
    system: MARKET_RESEARCH_SYSTEM_PROMPT,
    user: baseUserPrompt,
    locale: input.locale,
    kind: 'market_research',
    marketResearch: researchContext,
  });

  let parsed = MarketResearchReportSchema.safeParse(completion.raw);
  let usage = completion.usage;

  if (!parsed.success) {
    const repairHint = repairHintFromIssues(parsed.error.issues);
    const repaired = await provider.completeStructured({
      system: MARKET_RESEARCH_SYSTEM_PROMPT,
      user: buildMarketResearchPrompt({ ...promptInput, repairHint }),
      locale: input.locale,
      kind: 'market_research',
      marketResearch: researchContext,
    });
    usage = {
      promptTokens: completion.usage.promptTokens + repaired.usage.promptTokens,
      completionTokens: completion.usage.completionTokens + repaired.usage.completionTokens,
    };
    parsed = MarketResearchReportSchema.safeParse(repaired.raw);

    if (!parsed.success) {
      throw new AiGatewayError('AI_OUTPUT_INVALID', parsed.error.issues);
    }
  }

  return {
    research: sanitizeResearchCitations(parsed.data, input.webEvidence),
    provider: provider.id,
    model: provider.model,
    usage,
    estimatedCostUsd: estimateCostUsd(provider.model, usage),
    billingSource: provider.billingSource,
  };
}

export interface AdvisoryBoardInput {
  title?: string;
  contentMd: string;
  timelineText: string;
  researchContext?: string;
  currencyCode?: string;
  locale: AiLocale;
  privacy: {
    allowAiProcessing: boolean;
    isVault: boolean;
  };
}

export interface AdvisoryBoardGatewayResult {
  report: AdvisoryBoardReport;
  provider: string;
  model: string;
  usage: { promptTokens: number; completionTokens: number };
  estimatedCostUsd: number | null;
  billingSource: 'platform_credit' | 'user_byok';
}

export async function runAdvisoryBoard(
  input: AdvisoryBoardInput,
  provider: EnrichmentProvider,
): Promise<AdvisoryBoardGatewayResult> {
  assertAiAllowed(input.privacy);

  if (!provider.completeStructured) {
    throw new AiGatewayError('AI_PROVIDER_UNSUPPORTED');
  }

  const baseUserPrompt = buildAdvisoryBoardPrompt({
    locale: input.locale,
    currencyCode: input.currencyCode,
    title: input.title,
    contentMd: input.contentMd,
    timelineText: input.timelineText,
    researchContext: input.researchContext,
  });
  if (baseUserPrompt.length > MAX_AI_INPUT_LENGTH) {
    throw new AiGatewayError('AI_INPUT_TOO_LONG');
  }

  const currencyCode =
    input.currencyCode?.trim() || (input.locale === 'tr' ? 'TRY' : 'USD');
  const boardContext = {
    title: input.title?.trim() ?? '',
    contentMd: input.contentMd,
    timelineText: input.timelineText,
    researchContext: input.researchContext ?? '',
    currencyCode,
  };

  const completion = await provider.completeStructured({
    system: ADVISORY_BOARD_SYSTEM_PROMPT,
    user: baseUserPrompt,
    locale: input.locale,
    kind: 'advisory_board',
    advisoryBoard: boardContext,
  });

  let parsed = AdvisoryBoardReportSchema.safeParse(completion.raw);
  let usage = completion.usage;

  if (!parsed.success) {
    const repairHint = repairHintFromIssues(parsed.error.issues);
    const repaired = await provider.completeStructured({
      system: ADVISORY_BOARD_SYSTEM_PROMPT,
      user: buildAdvisoryBoardPrompt({
        locale: input.locale,
        currencyCode: input.currencyCode,
        title: input.title,
        contentMd: input.contentMd,
        timelineText: input.timelineText,
        researchContext: input.researchContext,
        repairHint,
      }),
      locale: input.locale,
      kind: 'advisory_board',
      advisoryBoard: boardContext,
    });
    usage = {
      promptTokens: completion.usage.promptTokens + repaired.usage.promptTokens,
      completionTokens: completion.usage.completionTokens + repaired.usage.completionTokens,
    };
    parsed = AdvisoryBoardReportSchema.safeParse(repaired.raw);

    if (!parsed.success) {
      throw new AiGatewayError('AI_OUTPUT_INVALID', parsed.error.issues);
    }
  }

  return {
    report: parsed.data,
    provider: provider.id,
    model: provider.model,
    usage,
    estimatedCostUsd: estimateCostUsd(provider.model, usage),
    billingSource: provider.billingSource,
  };
}

export interface ActionPlanInput {
  title?: string;
  contentMd: string;
  timelineText: string;
  researchContext?: string;
  advisoryContext?: string;
  currencyCode?: string;
  locale: AiLocale;
  privacy: {
    allowAiProcessing: boolean;
    isVault: boolean;
  };
}

export interface ActionPlanGatewayResult {
  plan: ActionPlan;
  provider: string;
  model: string;
  usage: { promptTokens: number; completionTokens: number };
  estimatedCostUsd: number | null;
  billingSource: 'platform_credit' | 'user_byok';
}

export async function runActionPlanMvp(
  input: ActionPlanInput,
  provider: EnrichmentProvider,
): Promise<ActionPlanGatewayResult> {
  assertAiAllowed(input.privacy);

  if (!provider.completeStructured) {
    throw new AiGatewayError('AI_PROVIDER_UNSUPPORTED');
  }

  const baseUserPrompt = buildActionPlanPrompt({
    locale: input.locale,
    currencyCode: input.currencyCode,
    title: input.title,
    contentMd: input.contentMd,
    timelineText: input.timelineText,
    researchContext: input.researchContext,
    advisoryContext: input.advisoryContext,
  });
  if (baseUserPrompt.length > MAX_AI_INPUT_LENGTH) {
    throw new AiGatewayError('AI_INPUT_TOO_LONG');
  }

  const currencyCode =
    input.currencyCode?.trim() || (input.locale === 'tr' ? 'TRY' : 'USD');
  const planContext = {
    title: input.title?.trim() ?? '',
    contentMd: input.contentMd,
    timelineText: input.timelineText,
    researchContext: input.researchContext ?? '',
    advisoryContext: input.advisoryContext ?? '',
    currencyCode,
  };

  const completion = await provider.completeStructured({
    system: ACTION_PLAN_SYSTEM_PROMPT,
    user: baseUserPrompt,
    locale: input.locale,
    kind: 'action_plan',
    actionPlan: planContext,
  });

  let parsed = ActionPlanSchema.safeParse(completion.raw);
  let usage = completion.usage;

  if (!parsed.success) {
    const repairHint = repairHintFromIssues(parsed.error.issues);
    const repaired = await provider.completeStructured({
      system: ACTION_PLAN_SYSTEM_PROMPT,
      user: buildActionPlanPrompt({
        locale: input.locale,
        currencyCode: input.currencyCode,
        title: input.title,
        contentMd: input.contentMd,
        timelineText: input.timelineText,
        researchContext: input.researchContext,
        advisoryContext: input.advisoryContext,
        repairHint,
      }),
      locale: input.locale,
      kind: 'action_plan',
      actionPlan: planContext,
    });
    usage = {
      promptTokens: completion.usage.promptTokens + repaired.usage.promptTokens,
      completionTokens: completion.usage.completionTokens + repaired.usage.completionTokens,
    };
    parsed = ActionPlanSchema.safeParse(repaired.raw);

    if (!parsed.success) {
      throw new AiGatewayError('AI_OUTPUT_INVALID', parsed.error.issues);
    }
  }

  return {
    plan: parsed.data,
    provider: provider.id,
    model: provider.model,
    usage,
    estimatedCostUsd: estimateCostUsd(provider.model, usage),
    billingSource: provider.billingSource,
  };
}

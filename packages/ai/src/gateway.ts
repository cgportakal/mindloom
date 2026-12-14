import { estimateCostUsd } from './cost';
import { Layer1EnrichmentSchema } from './enrichment-schema';
import { assertAiAllowed } from './privacy';
import {
  DOCUMENT_SYNTHESIS_SYSTEM_PROMPT,
  SOCRATIC_SYSTEM_PROMPT,
  buildDocumentSynthesisPrompt,
  buildSocraticPrompt,
} from './prompts';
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

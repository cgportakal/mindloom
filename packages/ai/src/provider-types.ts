import type { Layer1Enrichment } from './enrichment-schema';
import type { SocraticHistoryItem } from './socratic-schema';
import type { DocumentSynthesis } from './synthesis-schema';
import type { MarketPlaceEvidence, MarketWebEvidence } from './market-research-schema';
import type { AdvisoryBoardReport } from './advisory-board-schema';
import type { ActionPlan } from './action-plan-schema';
import type { AiPrivacyContext } from './privacy';
import type { TokenUsage } from './cost';

export type AiLocale = 'tr' | 'en';
export type AiBillingSource = 'platform_credit' | 'user_byok';

export interface EnrichmentInput {
  text: string;
  locale: AiLocale;
  privacy: AiPrivacyContext;
  existingTitle?: string;
  /** Önceki geçersiz çıktıdan gelen düzeltme ipucu (tek yeniden deneme). */
  repairHint?: string;
}

export interface ProviderCompletion {
  raw: unknown;
  usage: TokenUsage;
}

export interface StructuredPromptInput {
  system: string;
  user: string;
  locale: AiLocale;
  kind?:
    | 'socratic'
    | 'document_synthesis'
    | 'market_research'
    | 'advisory_board'
    | 'action_plan';
  /**
   * Yerel stub sağlayıcısının sohbet geçmişini ayrıştırmadan kapsama
   * hesaplayabilmesi için isteğe bağlı bağlam. Harici sağlayıcılar bu alanı
   * model isteğine göndermez.
   */
  socratic?: {
    content: string;
    history: SocraticHistoryItem[];
  };
  /**
   * Yerel stub sağlayıcısının canlı doküman sentezini deterministik
   * üretebilmesi için isteğe bağlı bağlam. Harici sağlayıcılar kullanmaz.
   */
  synthesis?: {
    currentContent: string;
    timelineText: string;
  };
  /**
   * Yerel stub sağlayıcısının pazar araştırması raporunu toplanan kanıtlardan
   * deterministik üretebilmesi için isteğe bağlı bağlam.
   */
  marketResearch?: {
    title: string;
    locationQuery: string;
    businessCategory: string;
    currencyCode: string;
    webEvidence: MarketWebEvidence[];
    places: MarketPlaceEvidence[];
  };
  /**
   * Yerel stub sağlayıcısının danışma kurulu raporunu deterministik üretmesi
   * için isteğe bağlı bağlam.
   */
  advisoryBoard?: {
    title: string;
    contentMd: string;
    timelineText: string;
    researchContext: string;
    currencyCode: string;
  };
  /**
   * Yerel stub sağlayıcısının MVP çıkarıcı planını deterministik üretmesi
   * için isteğe bağlı bağlam.
   */
  actionPlan?: {
    title: string;
    contentMd: string;
    timelineText: string;
    researchContext: string;
    advisoryContext: string;
    currencyCode: string;
  };
}

export interface EnrichmentProvider {
  id: string;
  model: string;
  billingSource: AiBillingSource;
  complete(input: EnrichmentInput): Promise<ProviderCompletion>;
  completeStructured?(input: StructuredPromptInput): Promise<ProviderCompletion>;
}

export interface EnrichmentResult {
  enrichment: Layer1Enrichment;
  provider: string;
  model: string;
  usage: TokenUsage;
  estimatedCostUsd: number | null;
  billingSource: AiBillingSource;
}

export interface DocumentSynthesisResult {
  synthesis: DocumentSynthesis;
  provider: string;
  model: string;
  usage: TokenUsage;
  estimatedCostUsd: number | null;
  billingSource: AiBillingSource;
}

export interface MarketResearchResult {
  research: import('./market-research-schema').MarketResearchReport;
  provider: string;
  model: string;
  usage: TokenUsage;
  estimatedCostUsd: number | null;
  billingSource: AiBillingSource;
}

export interface AdvisoryBoardResult {
  report: AdvisoryBoardReport;
  provider: string;
  model: string;
  usage: TokenUsage;
  estimatedCostUsd: number | null;
  billingSource: AiBillingSource;
}

export interface ActionPlanResult {
  plan: ActionPlan;
  provider: string;
  model: string;
  usage: TokenUsage;
  estimatedCostUsd: number | null;
  billingSource: AiBillingSource;
}

import type { Layer1Enrichment } from './enrichment-schema';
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

export interface EnrichmentProvider {
  id: string;
  model: string;
  billingSource: AiBillingSource;
  complete(input: EnrichmentInput): Promise<ProviderCompletion>;
}

export interface EnrichmentResult {
  enrichment: Layer1Enrichment;
  provider: string;
  model: string;
  usage: TokenUsage;
  estimatedCostUsd: number | null;
  billingSource: AiBillingSource;
}

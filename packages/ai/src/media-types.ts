import type { AiPrivacyContext } from './privacy';
import type { AiBillingSource, AiLocale } from './provider-types';

/** FR-CAP-02 (ses → metin) ve FR-CAP-03 (görsel → metin) iş türleri. */
export type MediaKind = 'transcribe' | 'ocr';

export interface MediaProviderInput {
  data: ArrayBuffer;
  mimeType: string;
  locale: AiLocale;
  /** Örn. dosya adı; sağlayıcı ipuçları için kullanılabilir. */
  fileName?: string;
}

export interface MediaProviderOutput {
  text: string;
  language: string | null;
}

export interface MediaProvider {
  id: string;
  model: string;
  billingSource: AiBillingSource;
  transcribe(input: MediaProviderInput): Promise<MediaProviderOutput>;
  ocr(input: MediaProviderInput): Promise<MediaProviderOutput>;
}

export interface MediaProcessingInput {
  kind: MediaKind;
  data: ArrayBuffer;
  mimeType: string;
  locale: AiLocale;
  privacy: AiPrivacyContext;
  fileName?: string;
}

export interface MediaProcessingResult {
  kind: MediaKind;
  text: string;
  language: string | null;
  provider: string;
  model: string;
  billingSource: AiBillingSource;
  byteLength: number;
}

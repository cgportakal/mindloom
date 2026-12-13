import type { MediaProvider, MediaProviderInput, MediaProviderOutput } from '../media-types';

/**
 * Anahtar gerektirmeyen deterministik sağlayıcı. `MEDIA_PROVIDER=stub` iken
 * (varsayılan) kullanılır; çıktı dosya boyu/MIME türüne göre sabittir ve
 * testlerde ağ çağrısı yapılmaz.
 */
export class StubMediaProvider implements MediaProvider {
  readonly id = 'stub';
  readonly model = 'stub-media-v1';
  readonly billingSource = 'platform_credit' as const;

  async transcribe(input: MediaProviderInput): Promise<MediaProviderOutput> {
    const prefix = input.locale === 'en' ? 'Stub transcript' : 'Stub transkript';
    return {
      text: `${prefix}: ${input.mimeType} · ${input.data.byteLength} bayt ses kaydı.`,
      language: input.locale,
    };
  }

  async ocr(input: MediaProviderInput): Promise<MediaProviderOutput> {
    return {
      text: `Stub OCR: ${input.mimeType} · ${input.data.byteLength} bayt görsel.`,
      language: input.locale,
    };
  }
}

import { StubMediaProvider } from '@mindloom/ai';
import type { MediaProvider } from '@mindloom/ai';

/**
 * STT/OCR sağlayıcı seçimi. Anahtar gerektirmeyen `stub` varsayılandır; gerçek
 * sağlayıcı (OpenAI Whisper / Vision veya Groq) eklendiğinde `MEDIA_PROVIDER`
 * ile seçilecek. Sağlayıcı kararı verilene kadar kuyruk ve arayüz çalışır.
 */
export function resolveMediaProvider(): MediaProvider {
  const requested = (process.env.MEDIA_PROVIDER ?? 'stub').trim().toLowerCase();

  if (requested === '' || requested === 'stub') {
    return new StubMediaProvider();
  }

  throw new Error(`MEDIA_PROVIDER_UNSUPPORTED: ${requested}`);
}

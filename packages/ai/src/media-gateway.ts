import { AiGatewayError } from './gateway';
import { assertAiAllowed } from './privacy';
import type {
  MediaKind,
  MediaProcessingInput,
  MediaProcessingResult,
  MediaProvider,
} from './media-types';

/** Whisper uç noktalarının kabul ettiği en büyük ses boyutu. */
export const MAX_MEDIA_AUDIO_BYTES = 25 * 1024 * 1024;
/** Görsel/OCR için makul üst sınır (indirilen dosya bellekte tutulur). */
export const MAX_MEDIA_IMAGE_BYTES = 10 * 1024 * 1024;

const AUDIO_MIME_PREFIX = 'audio/';
const VIDEO_MIME_PREFIX = 'video/';
const IMAGE_MIME_PREFIX = 'image/';

/**
 * MIME türünden iş türünü türetir. Desteklenmeyen türler kuyrukta tutulmaz,
 * çağıran taraf işi `skipped` olarak arşivler.
 */
export function mediaKindForMimeType(mimeType: string): MediaKind | null {
  const normalized = mimeType.trim().toLowerCase();
  if (normalized.startsWith(AUDIO_MIME_PREFIX) || normalized.startsWith(VIDEO_MIME_PREFIX)) {
    return 'transcribe';
  }
  if (normalized.startsWith(IMAGE_MIME_PREFIX)) {
    return 'ocr';
  }
  return null;
}

export function maxBytesForKind(kind: MediaKind): number {
  return kind === 'transcribe' ? MAX_MEDIA_AUDIO_BYTES : MAX_MEDIA_IMAGE_BYTES;
}

/**
 * STT/OCR ağ geçidi. Mahremiyet kilidi sağlayıcıya gitmeden önce doğrulanır;
 * Vault veya `allow_ai_processing = false` olan içerik hiçbir koşulda dış
 * sağlayıcıya gönderilmez.
 */
export async function processMedia(
  input: MediaProcessingInput,
  provider: MediaProvider,
): Promise<MediaProcessingResult> {
  assertAiAllowed(input.privacy);

  if (input.data.byteLength === 0) {
    throw new AiGatewayError('MEDIA_INPUT_EMPTY');
  }

  if (input.data.byteLength > maxBytesForKind(input.kind)) {
    throw new AiGatewayError('MEDIA_INPUT_TOO_LARGE');
  }

  const expectedKind = mediaKindForMimeType(input.mimeType);
  if (expectedKind === null) {
    throw new AiGatewayError('MEDIA_UNSUPPORTED_MIME');
  }
  if (expectedKind !== input.kind) {
    throw new AiGatewayError('MEDIA_KIND_MISMATCH');
  }

  const providerInput = {
    data: input.data,
    mimeType: input.mimeType,
    locale: input.locale,
    fileName: input.fileName,
  };

  const output =
    input.kind === 'transcribe'
      ? await provider.transcribe(providerInput)
      : await provider.ocr(providerInput);

  const text = output.text.trim();
  if (!text) {
    throw new AiGatewayError('MEDIA_OUTPUT_EMPTY');
  }

  return {
    kind: input.kind,
    text,
    language: output.language,
    provider: provider.id,
    model: provider.model,
    billingSource: provider.billingSource,
    byteLength: input.data.byteLength,
  };
}

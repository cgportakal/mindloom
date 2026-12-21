import {
  EMBEDDING_DIMENSION,
  EmbeddingError,
  type EmbeddingProvider,
} from '../embedding-types';
import type { MediaProvider, MediaProviderInput, MediaProviderOutput } from '../media-types';
import type {
  EnrichmentInput,
  EnrichmentProvider,
  ProviderCompletion,
  StructuredPromptInput,
} from '../provider-types';
import { LAYER1_SYSTEM_PROMPT, buildLayer1Prompt } from '../prompts';
import { AiProviderError } from './provider-error';

export const GOOGLE_AI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_TEXT_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_EMBEDDING_MODEL = 'gemini-embedding-001';
const DEFAULT_TIMEOUT_MS = 60_000;

interface GoogleOptions {
  apiKey: string;
  billingSource?: 'platform_credit' | 'user_byok';
  model?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Buffer/btoa olmadan Ã§alÄ±ÅŸan base64; Node ve tarayÄ±cÄ±da aynÄ± sonucu verir. */
export function bytesToBase64(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes);
  let result = '';

  for (let index = 0; index < view.length; index += 3) {
    const first = view[index];
    const second = index + 1 < view.length ? view[index + 1] : 0;
    const third = index + 2 < view.length ? view[index + 2] : 0;

    result += BASE64_CHARS[first >> 2];
    result += BASE64_CHARS[((first & 0x03) << 4) | (second >> 4)];
    result += index + 1 < view.length ? BASE64_CHARS[((second & 0x0f) << 2) | (third >> 6)] : '=';
    result += index + 2 < view.length ? BASE64_CHARS[third & 0x3f] : '=';
  }

  return result;
}

interface GoogleResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: unknown }>;
    };
  }>;
  usageMetadata?: {
    promptTokenCount?: unknown;
    candidatesTokenCount?: unknown;
  };
}

function readGeneratedText(payload: unknown): string {
  if (!isRecord(payload)) {
    throw new AiProviderError('GOOGLE_INVALID_RESPONSE');
  }

  const response = payload as GoogleResponse;
  const parts = response.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) {
    throw new AiProviderError('GOOGLE_EMPTY_RESPONSE');
  }

  const text = parts
    .map((part) => (typeof part?.text === 'string' ? part.text : ''))
    .join('')
    .trim();

  if (!text) {
    throw new AiProviderError('GOOGLE_EMPTY_RESPONSE');
  }

  return text;
}

function readUsage(payload: unknown): { promptTokens: number; completionTokens: number } {
  if (!isRecord(payload)) {
    return { promptTokens: 0, completionTokens: 0 };
  }

  const usage = (payload as GoogleResponse).usageMetadata;
  const prompt = usage?.promptTokenCount;
  const completion = usage?.candidatesTokenCount;

  return {
    promptTokens: typeof prompt === 'number' && prompt > 0 ? prompt : 0,
    completionTokens: typeof completion === 'number' && completion > 0 ? completion : 0,
  };
}

async function generateContent(
  options: GoogleOptions,
  model: string,
  body: Record<string, unknown>,
): Promise<{ payload: unknown; text: string }> {
  const apiKey = options.apiKey.trim();
  if (!apiKey) {
    throw new AiProviderError('GOOGLE_API_KEY_MISSING');
  }

  const baseUrl = (options.baseUrl?.trim() || GOOGLE_AI_BASE_URL).replace(/\/$/, '');
  const fetchImpl = options.fetchImpl ?? fetch;

  let response: Response;
  try {
    response = await fetchImpl(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch {
    throw new AiProviderError('GOOGLE_NETWORK_ERROR');
  }

  if (!response.ok) {
    throw new AiProviderError('GOOGLE_HTTP_ERROR', response.status);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new AiProviderError('GOOGLE_INVALID_RESPONSE');
  }

  return { payload, text: readGeneratedText(payload) };
}

/** Katman-1 zenginleÅŸtirme: JSON ÅŸemalÄ± yanÄ±t, sÄ±caklÄ±k 0.2. */
export function createGoogleEnrichmentProvider(options: GoogleOptions): EnrichmentProvider {
  const model = options.model?.trim() || DEFAULT_TEXT_MODEL;

  return {
    id: 'google',
    model,
    billingSource: options.billingSource ?? 'platform_credit',
    async complete(input: EnrichmentInput): Promise<ProviderCompletion> {
      const { payload, text } = await generateContent(options, model, {
        systemInstruction: { parts: [{ text: LAYER1_SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: buildLayer1Prompt(input) }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      });

      let raw: unknown;
      try {
        raw = JSON.parse(text);
      } catch {
        throw new AiProviderError('GOOGLE_INVALID_JSON');
      }

      return { raw, usage: readUsage(payload) };
    },
    async completeStructured(input: StructuredPromptInput): Promise<ProviderCompletion> {
      const { payload, text } = await generateContent(options, model, {
        systemInstruction: { parts: [{ text: input.system }] },
        contents: [{ role: 'user', parts: [{ text: input.user }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
        },
      });

      let raw: unknown;
      try {
        raw = JSON.parse(text);
      } catch {
        throw new AiProviderError('GOOGLE_INVALID_JSON');
      }

      return { raw, usage: readUsage(payload) };
    },
  };
}

function inlinePart(input: MediaProviderInput): Record<string, unknown> {
  return {
    inlineData: {
      mimeType: input.mimeType,
      data: bytesToBase64(input.data),
    },
  };
}

/** STT + OCR: ses/gÃ¶rsel baytlarÄ±nÄ± satÄ±r iÃ§i (inline) parÃ§a olarak gÃ¶nderir. */
export function createGoogleMediaProvider(options: GoogleOptions): MediaProvider {
  const model = options.model?.trim() || DEFAULT_TEXT_MODEL;

  async function run(input: MediaProviderInput, instruction: string): Promise<MediaProviderOutput> {
    const { text } = await generateContent(options, model, {
      contents: [
        {
          role: 'user',
          parts: [{ text: instruction }, inlinePart(input)],
        },
      ],
      generationConfig: { temperature: 0 },
    });

    return { text, language: input.locale };
  }

  return {
    id: 'google',
    model,
    billingSource: options.billingSource ?? 'platform_credit',
    async transcribe(input) {
      return run(
        input,
        'Transcribe the speech in this audio verbatim in its original language. ' +
          'Do not translate. Return only the transcript text, without commentary or speaker labels.',
      );
    },
    async ocr(input) {
      return run(
        input,
        'Extract every piece of visible text from this image exactly as written. ' +
          'Preserve line breaks. Return only the extracted text, without commentary.',
      );
    },
  };
}

interface GoogleEmbeddingResponse {
  embedding?: { values?: unknown };
}

/** 1536 boyutlu embedding; `gemini-embedding-001` Matryoshka Ã§Ä±ktÄ±sÄ±nÄ± kullanÄ±r. */
export function createGoogleEmbeddingProvider(options: GoogleOptions): EmbeddingProvider {
  const model = options.model?.trim() || DEFAULT_EMBEDDING_MODEL;
  const apiKey = options.apiKey.trim();
  const baseUrl = (options.baseUrl?.trim() || GOOGLE_AI_BASE_URL).replace(/\/$/, '');
  const fetchImpl = options.fetchImpl ?? fetch;

  if (!apiKey) {
    throw new EmbeddingError('GOOGLE_API_KEY_MISSING');
  }

  async function embedOne(text: string): Promise<number[]> {
    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}/models/${encodeURIComponent(model)}:embedContent`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          model: `models/${model}`,
          content: { parts: [{ text }] },
          outputDimensionality: EMBEDDING_DIMENSION,
        }),
        signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
      });
    } catch {
      throw new EmbeddingError('EMBEDDING_NETWORK_FAILED');
    }

    if (!response.ok) {
      throw new EmbeddingError(`EMBEDDING_HTTP_${response.status}`);
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new EmbeddingError('EMBEDDING_OUTPUT_INVALID');
    }

    const values = (payload as GoogleEmbeddingResponse)?.embedding?.values;
    if (!Array.isArray(values) || values.length !== EMBEDDING_DIMENSION) {
      throw new EmbeddingError('EMBEDDING_DIMENSION_MISMATCH');
    }

    const vector = values.map((value) => Number(value));
    if (vector.some((value) => !Number.isFinite(value))) {
      throw new EmbeddingError('EMBEDDING_VALUE_INVALID');
    }

    return vector;
  }

  return {
    id: 'google',
    model,
    dimension: EMBEDDING_DIMENSION,
    billingSource: options.billingSource ?? 'platform_credit',
    async embed(texts) {
      if (texts.length === 0) {
        throw new EmbeddingError('EMBEDDING_EMPTY_INPUT');
      }

      const inputs = texts.map((text) => text.trim());
      if (inputs.some((text) => text.length === 0)) {
        throw new EmbeddingError('EMBEDDING_EMPTY_INPUT');
      }

      return Promise.all(inputs.map((text) => embedOne(text)));
    },
  };
}

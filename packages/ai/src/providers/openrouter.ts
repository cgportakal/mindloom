import type {
  EnrichmentInput,
  EnrichmentProvider,
  ProviderCompletion,
  StructuredPromptInput,
} from '../provider-types';
import { LAYER1_SYSTEM_PROMPT, buildLayer1Prompt } from '../prompts';
import { AiProviderError } from './provider-error';

const DEFAULT_TIMEOUT_MS = 60_000;

export interface OpenRouterOptions {
  apiKey: string;
  model?: string;
  endpoint?: string;
  billingSource?: 'platform_credit' | 'user_byok';
  appName?: string;
  appUrl?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readUsage(value: unknown): { promptTokens: number; completionTokens: number } {
  if (!isRecord(value)) {
    return { promptTokens: 0, completionTokens: 0 };
  }

  const prompt = value.prompt_tokens;
  const completion = value.completion_tokens;

  return {
    promptTokens: typeof prompt === 'number' && prompt > 0 ? prompt : 0,
    completionTokens: typeof completion === 'number' && completion > 0 ? completion : 0,
  };
}

export function createOpenRouterProvider(options: OpenRouterOptions): EnrichmentProvider {
  const apiKey = options.apiKey.trim();
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY_MISSING');
  }

  const model = options.model?.trim() || 'google/gemini-2.5-flash';
  const endpoint = options.endpoint?.trim() || 'https://openrouter.ai/api/v1/chat/completions';

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  if (options.appUrl) {
    headers['HTTP-Referer'] = options.appUrl;
  }
  if (options.appName) {
    headers['X-Title'] = options.appName;
  }

  return {
    id: 'openrouter',
    model,
    billingSource: options.billingSource ?? 'platform_credit',
    async complete(input: EnrichmentInput) {
      let response: Response;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model,
            temperature: 0.2,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: LAYER1_SYSTEM_PROMPT },
              { role: 'user', content: buildLayer1Prompt(input) },
            ],
          }),
          signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
        });
      } catch {
        throw new AiProviderError('OPENROUTER_NETWORK_ERROR');
      }

      if (!response.ok) {
        throw new AiProviderError('OPENROUTER_HTTP_ERROR', response.status);
      }

      const data: unknown = await response.json();
      if (!isRecord(data) || !Array.isArray(data.choices) || data.choices.length === 0) {
        throw new AiProviderError('OPENROUTER_EMPTY_RESPONSE');
      }

      const choice = data.choices[0];
      if (!isRecord(choice) || !isRecord(choice.message)) {
        throw new AiProviderError('OPENROUTER_EMPTY_RESPONSE');
      }

      const content = choice.message.content;
      if (typeof content !== 'string') {
        throw new AiProviderError('OPENROUTER_EMPTY_RESPONSE');
      }

      let raw: unknown;
      try {
        raw = JSON.parse(content);
      } catch {
        throw new AiProviderError('OPENROUTER_INVALID_JSON');
      }

      return {
        raw,
        usage: readUsage(data.usage),
      };
    },
    async completeStructured(input: StructuredPromptInput): Promise<ProviderCompletion> {
      let response: Response;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model,
            temperature: 0.3,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: input.system },
              { role: 'user', content: input.user },
            ],
          }),
          signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
        });
      } catch {
        throw new AiProviderError('OPENROUTER_NETWORK_ERROR');
      }

      if (!response.ok) {
        throw new AiProviderError('OPENROUTER_HTTP_ERROR', response.status);
      }

      const data: unknown = await response.json();
      if (!isRecord(data) || !Array.isArray(data.choices) || data.choices.length === 0) {
        throw new AiProviderError('OPENROUTER_EMPTY_RESPONSE');
      }

      const choice = data.choices[0];
      if (!isRecord(choice) || !isRecord(choice.message)) {
        throw new AiProviderError('OPENROUTER_EMPTY_RESPONSE');
      }

      const content = choice.message.content;
      if (typeof content !== 'string') {
        throw new AiProviderError('OPENROUTER_EMPTY_RESPONSE');
      }

      let raw: unknown;
      try {
        raw = JSON.parse(content);
      } catch {
        throw new AiProviderError('OPENROUTER_INVALID_JSON');
      }

      return {
        raw,
        usage: readUsage(data.usage),
      };
    },
  };
}

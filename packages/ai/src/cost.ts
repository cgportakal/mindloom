export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
}

interface ModelPrice {
  inputPerMillion: number;
  outputPerMillion: number;
}

const MODEL_PRICES: Record<string, ModelPrice> = {
  'google/gemini-2.5-flash': { inputPerMillion: 0.3, outputPerMillion: 2.5 },
  'gemini-3.5-flash-lite': { inputPerMillion: 0.1, outputPerMillion: 0.4 },
  'google/gemini-3.5-flash-lite': { inputPerMillion: 0.1, outputPerMillion: 0.4 },
  'gemini-embedding-001': { inputPerMillion: 0.15, outputPerMillion: 0 },
  'openai/gpt-4o-mini': { inputPerMillion: 0.15, outputPerMillion: 0.6 },
  'anthropic/claude-3.5-haiku': { inputPerMillion: 0.8, outputPerMillion: 4 },
};

function safeTokens(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function estimateCostUsd(model: string, usage: TokenUsage): number | null {
  const price = MODEL_PRICES[model];
  if (!price) {
    return null;
  }

  const promptTokens = safeTokens(usage.promptTokens);
  const completionTokens = safeTokens(usage.completionTokens);
  const cost =
    (promptTokens / 1_000_000) * price.inputPerMillion +
    (completionTokens / 1_000_000) * price.outputPerMillion;

  return Number(cost.toFixed(8));
}

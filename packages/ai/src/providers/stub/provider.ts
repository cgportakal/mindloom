import type { EnrichmentInput, EnrichmentProvider, ProviderCompletion, StructuredPromptInput } from '../../provider-types';
import { type SocraticCoach } from '../../socratic-schema';
import { type DocumentSynthesis } from '../../synthesis-schema';
import { QUESTION_SETS, normalize, classify, buildTitle, buildSummary, buildTags, estimateTokens } from './helpers';
import { buildStubCoach, buildStubSynthesis, buildStubMarketResearch, buildStubAdvisoryBoard, buildStubActionPlan } from './builders';

export function createStubProvider(): EnrichmentProvider {
  return {
    id: 'stub',
    model: 'stub-deterministic',
    billingSource: 'platform_credit',
    async complete(input: EnrichmentInput): Promise<ProviderCompletion> {
      const text = normalize(input.text);
      const nodeType = classify(text);
      const title = buildTitle(input.text);
      const summary = buildSummary(input.text);
      const tags = buildTags(input.text, input.locale);
      const questions = QUESTION_SETS[nodeType][input.locale];

      const raw = { title, summary, nodeType, tags, questions };
      const promptTokens = estimateTokens(`${input.text}\n${input.existingTitle ?? ''}`);
      const completionTokens = estimateTokens(
        [title, summary, tags.join(' '), questions.join(' ')].join('\n'),
      );

      return {
        raw,
        usage: { promptTokens, completionTokens },
      };
    },
    async completeStructured(input: StructuredPromptInput): Promise<ProviderCompletion> {
      const raw =
        input.kind === 'document_synthesis'
          ? buildStubSynthesis(input)
          : input.kind === 'market_research'
            ? buildStubMarketResearch(input)
            : input.kind === 'advisory_board'
              ? buildStubAdvisoryBoard(input)
              : input.kind === 'action_plan'
                ? buildStubActionPlan(input)
                : buildStubCoach(input);
      const promptTokens = estimateTokens(`${input.system}\n${input.user}`);
      const completionText =
        input.kind === 'document_synthesis'
          ? `${(raw as DocumentSynthesis).changeSummary}\n${(raw as DocumentSynthesis).synthesizedContent}`
          : input.kind === 'market_research' ||
              input.kind === 'advisory_board' ||
              input.kind === 'action_plan'
            ? JSON.stringify(raw)
            : [
                (raw as SocraticCoach).nextQuestion ?? '',
                (raw as SocraticCoach).missingDimensions.join(' '),
                (raw as SocraticCoach).suggestions.join(' '),
              ].join('\n');
      const completionTokens = estimateTokens(completionText);

      return {
        raw,
        usage: { promptTokens, completionTokens },
      };
    },
  };
}

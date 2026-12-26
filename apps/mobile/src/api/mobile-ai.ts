import { getSupabaseClient } from '../lib/supabase';
import {
  postMobileAi,
  type ActionPlanImportInput,
  type ActionPlanImportSuccess,
  type ActionPlanSuccess,
  type AdvisoryBoardSuccess,
  type AdvisoryPivotInput,
  type AdvisoryPivotSuccess,
  type MobileAiLocale,
  type MarketResearchInput,
  type MarketResearchSuccess,
  type MobileAiRequestOptions,
  type MobileAiResult,
  type SocraticAnswerInput,
  type SocraticAnswerSuccess,
  type SocraticStartSuccess,
} from './mobile-ai-client';

export * from './mobile-ai-client';

async function resolveAccessToken(): Promise<string | null> {
  try {
    const { data } = await getSupabaseClient().auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

async function postWithAccessToken<T>(
  path: string,
  body: unknown,
  options: MobileAiRequestOptions = {},
): Promise<MobileAiResult<T>> {
  const accessToken = options.accessToken ?? (await resolveAccessToken());
  return postMobileAi<T>(path, body, { ...options, accessToken: accessToken ?? undefined });
}

export interface SynthesisPreviewData {
  analysisId: string;
  synthesizedContent: string;
  changeSummary: string;
  currentContent: string;
  currentVersionId: string;
  currentVersionNumber: number;
  sourceEntryCount: number;
}

export interface SynthesisPreviewSuccess {
  status: 'success';
  preview: SynthesisPreviewData;
  provider: string;
  model: string;
  estimatedCostUsd: number | null;
  usedStub: boolean;
}

export interface SynthesisApplyInput {
  ideaId: string;
  analysisId: string;
}

export interface SynthesisApplySuccess {
  status: 'success';
  versionId: string;
}

export function previewMobileSynthesis(
  ideaId: string,
  locale: MobileAiLocale = 'tr',
  options?: MobileAiRequestOptions,
): Promise<MobileAiResult<SynthesisPreviewSuccess>> {
  return postWithAccessToken<SynthesisPreviewSuccess>(
    '/api/mobile/ai/synthesis/preview',
    { ideaId, locale },
    options,
  );
}

export function applyMobileSynthesis(
  input: SynthesisApplyInput,
  options?: MobileAiRequestOptions,
): Promise<MobileAiResult<SynthesisApplySuccess>> {
  return postWithAccessToken<SynthesisApplySuccess>(
    '/api/mobile/ai/synthesis/apply',
    input,
    options,
  );
}

export function runMobileMarketResearch(
  input: MarketResearchInput,
  options?: MobileAiRequestOptions,
): Promise<MobileAiResult<MarketResearchSuccess>> {
  return postWithAccessToken<MarketResearchSuccess>(
    '/api/mobile/ai/market-research',
    input,
    options,
  );
}

export function runMobileAdvisoryBoard(
  ideaId: string,
  locale: MobileAiLocale = 'tr',
  options?: MobileAiRequestOptions,
): Promise<MobileAiResult<AdvisoryBoardSuccess>> {
  return postWithAccessToken<AdvisoryBoardSuccess>(
    '/api/mobile/ai/advisory-board',
    { ideaId, locale },
    options,
  );
}

export function createMobileAdvisoryPivotBranch(
  input: AdvisoryPivotInput,
  options?: MobileAiRequestOptions,
): Promise<MobileAiResult<AdvisoryPivotSuccess>> {
  return postWithAccessToken<AdvisoryPivotSuccess>(
    '/api/mobile/ai/advisory-board/pivot',
    input,
    options,
  );
}

export function runMobileActionPlan(
  ideaId: string,
  locale: MobileAiLocale = 'tr',
  options?: MobileAiRequestOptions,
): Promise<MobileAiResult<ActionPlanSuccess>> {
  return postWithAccessToken<ActionPlanSuccess>(
    '/api/mobile/ai/action-plan',
    { ideaId, locale },
    options,
  );
}

export function importMobileActionPlan(
  input: ActionPlanImportInput,
  options?: MobileAiRequestOptions,
): Promise<MobileAiResult<ActionPlanImportSuccess>> {
  return postWithAccessToken<ActionPlanImportSuccess>(
    '/api/mobile/ai/action-plan/import',
    input,
    options,
  );
}

export function startMobileSocraticSession(
  ideaId: string,
  locale: MobileAiLocale = 'tr',
  options?: MobileAiRequestOptions,
): Promise<MobileAiResult<SocraticStartSuccess>> {
  return postWithAccessToken<SocraticStartSuccess>(
    '/api/mobile/ai/socratic/start',
    { ideaId, locale },
    options,
  );
}

export function submitMobileSocraticAnswer(
  input: SocraticAnswerInput,
  options?: MobileAiRequestOptions,
): Promise<MobileAiResult<SocraticAnswerSuccess>> {
  return postWithAccessToken<SocraticAnswerSuccess>(
    '/api/mobile/ai/socratic/answer',
    input,
    options,
  );
}

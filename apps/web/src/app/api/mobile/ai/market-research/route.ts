import type { NextRequest } from 'next/server';
import { DEFAULT_RESEARCH_RADIUS_METERS } from '../../../../../lib/market-research';
import { runMarketResearchForUser } from '../../../../../lib/market-research-service';
import {
  authenticateMobileAi,
  isLocaleValue,
  jsonNoStore,
  mobileAiError,
  parseMobileJson,
} from '../../../../../lib/mobile-ai-http';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await authenticateMobileAi(request);
  if (!auth.ok) {
    return auth.response;
  }

  const parsed = await parseMobileJson(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { ideaId, location, category, radiusMeters: rawRadius, locale } = parsed.body;
  if (typeof ideaId !== 'string' || !isLocaleValue(locale)) {
    return mobileAiError('INVALID_REQUEST', 400);
  }

  const normalizedLocation = typeof location === 'string' ? location : '';
  const normalizedCategory = typeof category === 'string' ? category : '';
  const normalizedRadius =
    typeof rawRadius === 'number'
      ? rawRadius
      : typeof rawRadius === 'string' && rawRadius.trim() !== ''
        ? Number(rawRadius)
        : DEFAULT_RESEARCH_RADIUS_METERS;

  try {
    const result = await runMarketResearchForUser(auth.supabase, auth.userId, {
      ideaId,
      location: normalizedLocation,
      category: normalizedCategory,
      radiusMeters: normalizedRadius,
      locale,
    });
    return result.status === 'success' ? jsonNoStore(result) : mobileAiError(result.code);
  } catch {
    return mobileAiError('AI_FAILED');
  }
}

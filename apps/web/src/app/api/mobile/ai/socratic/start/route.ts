import type { NextRequest } from 'next/server';
import { startSocraticSessionForUser } from '../../../../../../lib/socratic-service';
import {
  authenticateMobileAi,
  isLocaleValue,
  jsonNoStore,
  mobileAiError,
  parseMobileJson,
} from '../../../../../../lib/mobile-ai-http';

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

  const { ideaId, locale } = parsed.body;
  if (typeof ideaId !== 'string' || !isLocaleValue(locale)) {
    return mobileAiError('INVALID_REQUEST', 400);
  }

  try {
    const result = await startSocraticSessionForUser(
      auth.supabase,
      auth.userId,
      ideaId,
      locale,
    );
    return result.status === 'success'
      ? jsonNoStore(result)
      : mobileAiError(result.code);
  } catch {
    return mobileAiError('AI_FAILED');
  }
}

import type { NextRequest } from 'next/server';
import { importActionPlanForUser } from '../../../../../../lib/action-plan-service';
import {
  authenticateMobileAi,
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

  const { ideaId, analysisId } = parsed.body;
  if (typeof ideaId !== 'string' || typeof analysisId !== 'string') {
    return mobileAiError('INVALID_REQUEST', 400);
  }

  try {
    const result = await importActionPlanForUser(auth.supabase, auth.userId, {
      ideaId,
      analysisId,
    });
    return result.status === 'success' ? jsonNoStore(result) : mobileAiError(result.code);
  } catch {
    return mobileAiError('AI_FAILED');
  }
}

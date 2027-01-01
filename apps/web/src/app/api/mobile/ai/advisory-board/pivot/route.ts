import type { NextRequest } from 'next/server';
import { createAdvisoryPivotBranchForUser } from '../../../../../../lib/advisory-board-service';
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

  const { ideaId, pivotIndex } = parsed.body;
  if (typeof ideaId !== 'string' || typeof pivotIndex !== 'number') {
    return mobileAiError('INVALID_REQUEST', 400);
  }

  try {
    const result = await createAdvisoryPivotBranchForUser(auth.supabase, auth.userId, {
      ideaId,
      pivotIndex,
    });
    return result.status === 'success' ? jsonNoStore(result) : mobileAiError(result.code);
  } catch {
    return mobileAiError('AI_FAILED');
  }
}

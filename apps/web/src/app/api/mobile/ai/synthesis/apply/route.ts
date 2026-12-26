import type { NextRequest } from 'next/server';
import { applyDocumentSynthesisForUser } from '../../../../../../lib/synthesis-service';
import {
  authenticateMobileAi,
  jsonNoStore,
  mobileAiError,
  parseMobileJson,
} from '../../../../../../lib/mobile-ai-http';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const parsed = await parseMobileJson(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { ideaId, analysisId } = parsed.body;
  if (typeof ideaId !== 'string' || typeof analysisId !== 'string') {
    return mobileAiError('INVALID_REQUEST', 400);
  }

  const auth = await authenticateMobileAi(request);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const result = await applyDocumentSynthesisForUser(auth.supabase, auth.userId, {
      ideaId,
      analysisId,
    });
    return result.status === 'success' ? jsonNoStore(result) : mobileAiError(result.code);
  } catch {
    return mobileAiError('AI_FAILED');
  }
}

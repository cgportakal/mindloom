'use server';

import { revalidatePath } from 'next/cache';
import type {
  MarketResearchActionInput,
  MarketResearchActionState,
} from '../../../lib/market-research-action-types';
import { runMarketResearchForUser } from '../../../lib/market-research-service';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export async function runMarketResearchAction(
  input: MarketResearchActionInput,
): Promise<MarketResearchActionState> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const result = await runMarketResearchForUser(supabase, user.id, input);
  if (result.status === 'success') {
    revalidatePath(`/ideas/${input.ideaId}`);
  }
  return result;
}

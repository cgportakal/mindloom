'use server';

import { revalidatePath } from 'next/cache';
import { isUuid } from '../lib/ideas';
import { decisionTransition, parseSerendipityDecision } from '../lib/serendipity';
import { createSupabaseServerClient } from '../lib/supabase/server';

interface OfferRow {
  id: string;
  node_id: string;
  workspace_id: string;
}

interface NodeRow {
  stage: string;
}

/**
 * FR-REM-02 hızlı karar akışı. Teklif sahibi doğrulanır, karar yazılır;
 * "şimdi geliştir" aşamayı filize, "arşivle" arşive taşır ve zaman akışına
 * aşama değişimi kaydı ekler. "Sonraya ertele" yalnızca teklifi erteler.
 */
export async function decideSerendipityAction(formData: FormData): Promise<void> {
  const offerId = formData.get('offerId');
  const decision = parseSerendipityDecision(formData.get('decision'));

  if (typeof offerId !== 'string' || !isUuid(offerId) || !decision) {
    return;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  const { data: offerData } = await supabase
    .from('serendipity_offers')
    .select('id, node_id, workspace_id')
    .eq('id', offerId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!offerData) {
    return;
  }

  const offer = offerData as OfferRow;
  const transition = decisionTransition(decision, new Date());

  const { error: offerError } = await supabase
    .from('serendipity_offers')
    .update({
      status: transition.status,
      snooze_until: transition.snoozeUntil,
      decided_at: transition.decidedAt,
    })
    .eq('id', offer.id)
    .eq('user_id', user.id);

  if (offerError) {
    return;
  }

  if (transition.nodeStage) {
    const { data: nodeData } = await supabase
      .from('mind_nodes')
      .select('stage')
      .eq('id', offer.node_id)
      .eq('created_by', user.id)
      .maybeSingle();

    const node = nodeData as NodeRow | null;

    if (node) {
      await supabase
        .from('mind_nodes')
        .update({ stage: transition.nodeStage })
        .eq('id', offer.node_id)
        .eq('created_by', user.id);

      await supabase.from('timeline_entries').insert({
        workspace_id: offer.workspace_id,
        node_id: offer.node_id,
        created_by: user.id,
        entry_type: 'stage_change',
        body_md: '',
        structured_payload: { from_stage: node.stage, to_stage: transition.nodeStage },
      });
    }
  }

  revalidatePath('/');
  revalidatePath(`/ideas/${offer.node_id}`);
}

import type { SupabaseClient } from '@supabase/supabase-js';
import { isUuid } from './ideas';
import {
  selectWeeklySeeds,
  staleCutoff,
  weekStart,
  type SeedCandidate,
  type SerendipityOfferSnapshot,
} from './serendipity';

export interface WeeklySeedItem {
  offerId: string;
  nodeId: string;
  title: string;
  updatedAt: string;
}

interface OfferRow {
  id: string;
  node_id: string;
  status: string;
  week_start: string;
  snooze_until: string | null;
}

interface SeedNodeRow {
  id: string;
  title: string;
  current_content_md: string;
  workspace_id: string;
  stage: string;
  updated_at: string;
}

function offerSnapshot(row: OfferRow): SerendipityOfferSnapshot {
  return {
    nodeId: row.node_id,
    status:
      row.status === 'promoted' || row.status === 'snoozed' || row.status === 'archived'
        ? row.status
        : 'pending',
    weekStart: row.week_start,
    snoozeUntil: row.snooze_until,
  };
}

/**
 * Bu haftanın serendipity tekliflerini döndürür; ilk çağrıda seçimi yapıp
 * `serendipity_offers` tablosuna yazar. Karar verilmiş hafta yeniden üretilmez.
 */
export async function ensureWeeklyOffers(
  supabase: SupabaseClient,
  userId: string,
  now: Date = new Date(),
): Promise<WeeklySeedItem[]> {
  const currentWeekStart = weekStart(now);

  const { data: offerData, error: offerError } = await supabase
    .from('serendipity_offers')
    .select('id, node_id, status, week_start, snooze_until')
    .eq('user_id', userId);

  if (offerError) {
    return [];
  }

  const offers = (offerData ?? []) as OfferRow[];
  const currentWeekOffers = offers.filter((offer) => offer.week_start === currentWeekStart);

  if (currentWeekOffers.length > 0) {
    return await hydrateOffers(supabase, currentWeekOffers.filter((offer) => offer.status === 'pending'));
  }

  const { data: nodeData, error: nodeError } = await supabase
    .from('mind_nodes')
    .select('id, title, current_content_md, workspace_id, stage, updated_at')
    .eq('created_by', userId)
    .eq('is_vault', false)
    .eq('stage', 'seed')
    .lte('updated_at', staleCutoff(now).toISOString())
    .order('updated_at', { ascending: true })
    .limit(30);

  if (nodeError) {
    return [];
  }

  const nodes = (nodeData ?? []) as SeedNodeRow[];
  const candidates: SeedCandidate[] = nodes.map((node) => ({
    id: node.id,
    title: node.title ?? '',
    contentMd: node.current_content_md ?? '',
    stage: node.stage,
    updatedAt: node.updated_at,
  }));

  const seeds = selectWeeklySeeds(candidates, {
    now,
    currentWeekStart,
    offers: offers.map(offerSnapshot),
  });

  if (seeds.length === 0) {
    return [];
  }

  const workspaceByNode = new Map(nodes.map((node) => [node.id, node.workspace_id]));
  const rows = seeds
    .filter((seed) => isUuid(workspaceByNode.get(seed.id)))
    .map((seed) => ({
      workspace_id: workspaceByNode.get(seed.id) as string,
      user_id: userId,
      node_id: seed.id,
      week_start: currentWeekStart,
    }));

  if (rows.length === 0) {
    return [];
  }

  const { data: inserted, error: insertError } = await supabase
    .from('serendipity_offers')
    .insert(rows)
    .select('id, node_id, status, week_start, snooze_until');

  if (insertError || !inserted) {
    // Eşzamanlı iki istek unique kısıtına takılabilir; mevcut teklifleri oku.
    const { data: retried } = await supabase
      .from('serendipity_offers')
      .select('id, node_id, status, week_start, snooze_until')
      .eq('user_id', userId)
      .eq('week_start', currentWeekStart);

    return await hydrateOffers(supabase, (retried ?? []) as OfferRow[]);
  }

  const titleByNode = new Map(nodes.map((node) => [node.id, node.title]));
  const updatedByNode = new Map(nodes.map((node) => [node.id, node.updated_at]));

  return (inserted as OfferRow[]).map((row) => ({
    offerId: row.id,
    nodeId: row.node_id,
    title: titleByNode.get(row.node_id)?.trim() || '',
    updatedAt: updatedByNode.get(row.node_id) ?? now.toISOString(),
  }));
}

async function hydrateOffers(
  supabase: SupabaseClient,
  offers: OfferRow[],
): Promise<WeeklySeedItem[]> {
  if (offers.length === 0) {
    return [];
  }

  const nodeIds = [...new Set(offers.map((offer) => offer.node_id))];
  const { data: nodeData } = await supabase
    .from('mind_nodes')
    .select('id, title, updated_at, is_vault')
    .in('id', nodeIds);

  const nodes = new Map(
    (
      (nodeData ?? []) as Array<{
        id: string;
        title: string;
        updated_at: string;
        is_vault: boolean;
      }>
    ).map((node) => [node.id, node]),
  );

  return offers.flatMap((offer) => {
    const node = nodes.get(offer.node_id);
    if (!node || node.is_vault) {
      return [];
    }

    return [
      {
        offerId: offer.id,
        nodeId: offer.node_id,
        title: node.title?.trim() || '',
        updatedAt: node.updated_at,
      },
    ];
  });
}

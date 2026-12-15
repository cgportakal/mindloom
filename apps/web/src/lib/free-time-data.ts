import type { SupabaseClient } from '@supabase/supabase-js';
import type { FreeTimeCandidate } from './free-time-types';

export const FREE_TIME_CANDIDATE_COLUMNS =
  'node_id, workspace_id, title, summary, tags, media_subtype, consumption_status, estimated_duration_minutes, progress_percent, cover_image_url, created_at';

export async function loadFreeTimeCandidates(
  supabase: SupabaseClient,
): Promise<FreeTimeCandidate[]> {
  const { data, error } = await supabase
    .from('v_free_time_candidates')
    .select(FREE_TIME_CANDIDATE_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error || !Array.isArray(data)) {
    return [];
  }

  return data as FreeTimeCandidate[];
}

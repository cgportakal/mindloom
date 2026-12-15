export type FreeTimeMode = 'focus' | 'read' | 'watch' | 'evening_movie';

export interface FreeTimeCandidate {
  node_id: string;
  workspace_id?: string;
  title: string;
  summary?: string | null;
  tags?: string[] | null;
  media_subtype: string;
  consumption_status: string;
  estimated_duration_minutes: number | null;
  progress_percent: number | string | null;
  cover_image_url: string | null;
  created_at: string;
}

export interface FreeTimeRecommendation extends FreeTimeCandidate {
  reason: string;
  actionHref: string;
}

export type FreeTimeErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'FAILED';

export type FreeTimeActionState =
  | {
      status: 'success';
      mode: FreeTimeMode;
      availableMinutes: number | null;
      recommendations: FreeTimeRecommendation[];
    }
  | { status: 'error'; code: FreeTimeErrorCode };

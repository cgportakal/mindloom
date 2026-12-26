import type { Session } from '@supabase/supabase-js';

export interface SessionSource {
  auth: {
    getSession: () => Promise<{
      data: { session: Session | null };
      error?: unknown;
    }>;
  };
}

export interface SessionLoadResult {
  session: Session | null;
  error: boolean;
}

export async function loadSessionOnce(source: SessionSource): Promise<SessionLoadResult> {
  try {
    const { data, error } = await source.auth.getSession();
    if (error) {
      return { session: null, error: true };
    }
    return { session: data.session, error: false };
  } catch {
    return { session: null, error: true };
  }
}

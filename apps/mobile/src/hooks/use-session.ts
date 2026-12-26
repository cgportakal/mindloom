import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabaseClient } from '../lib/supabase';
import { loadSessionOnce } from '../lib/session-load';

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setReloadKey((value) => value + 1);
  }, []);

  useEffect(() => {
    const supabase = getSupabaseClient();
    let mounted = true;

    void (async () => {
      try {
        const result = await loadSessionOnce(supabase);
        if (!mounted) {
          return;
        }
        if (result.error) {
          setSession(null);
          setError('SESSION_LOAD_FAILED');
        } else {
          setSession(result.session);
          setError(null);
        }
      } catch {
        if (mounted) {
          setSession(null);
          setError('SESSION_LOAD_FAILED');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) {
        return;
      }
      setSession(nextSession);
      setError(null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [reloadKey]);

  return { session, loading, error, retry };
}

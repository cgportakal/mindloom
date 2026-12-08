'use client';

import { createBrowserClient } from '@supabase/ssr';
import { getSupabasePublicEnv } from '../supabase-env';

export function createSupabaseBrowserClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createBrowserClient(url, publishableKey);
}

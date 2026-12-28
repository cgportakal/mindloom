'use client';

import type { Database } from '@mindloom/db';
import { createBrowserClient } from '@supabase/ssr';
import { getSupabasePublicEnv } from '../supabase-env';

export function createSupabaseBrowserClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createBrowserClient<Database>(url, publishableKey);
}

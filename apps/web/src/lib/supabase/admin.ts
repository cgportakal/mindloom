import 'server-only';
import type { Database } from '@mindloom/db';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublicEnv } from '../supabase-env';

/**
 * Server-only client. It uses the service role key to append trusted AI ledger
 * rows that authenticated users are not allowed to write directly.
 */
export function createSupabaseAdminClient(): SupabaseClient<Database> {
  const { url } = getSupabasePublicEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY_MISSING');
  }

  return createClient<Database>(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

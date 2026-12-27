'use server';

import { revalidatePath } from 'next/cache';
import { reportServerError } from '../lib/observability';
import { createSupabaseServerClient } from '../lib/supabase/server';

/**
 * Moves due pending reminders to the sent state. This write happens from a
 * client-triggered server action instead of the home page GET render so reads
 * remain safe/cacheable and rendering does not mutate data.
 */
export async function markDueReminders(): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return 0;
  }

  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('reminders')
    .update({ status: 'sent', last_sent_at: nowIso })
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .lte('remind_at', nowIso)
    .select('id');

  if (error) {
    await reportServerError(error, {
      source: 'web',
      action: 'home.reminders.markDue',
      method: 'POST',
      route: '/',
      routeType: 'action',
    });
    return 0;
  }

  const updated = Array.isArray(data) ? data.length : 0;
  if (updated > 0) {
    revalidatePath('/');
  }
  return updated;
}

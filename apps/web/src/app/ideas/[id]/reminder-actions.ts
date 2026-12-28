'use server';

import type { Database } from '@mindloom/db';
import { revalidatePath } from 'next/cache';
import { isUuid } from '../../../lib/ideas';
import { parseReminderText } from '../../../lib/reminder-nlp';
import { normalizeSnoozeMinutes, type ReminderActionState } from '../../../lib/reminder-action';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

interface ReminderNode {
  id: string;
  workspace_id: string;
  title: string;
}

function parseDateTimeLocal(raw: unknown): Date | null {
  if (typeof raw !== 'string' || !raw.trim()) {
    return null;
  }

  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function createReminderForIdea(
  _previousState: ReminderActionState,
  formData: FormData,
): Promise<ReminderActionState> {
  const ideaId = formData.get('ideaId');
  if (typeof ideaId !== 'string' || !isUuid(ideaId)) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: nodeData } = await supabase
    .from('mind_nodes')
    .select('id, workspace_id, title')
    .eq('id', ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as ReminderNode;
  const now = new Date();
  const explicit = parseDateTimeLocal(formData.get('datetimeLocal'));
  const text = formData.get('text');
  const naturalText = typeof text === 'string' ? text.trim() : '';

  let remindAt: Date;
  let kind: 'explicit_schedule' | 'natural_language' = 'explicit_schedule';

  if (explicit) {
    if (explicit.getTime() <= now.getTime()) {
      return { status: 'error', code: 'PAST' };
    }
    remindAt = explicit;
  } else {
    const parsed = parseReminderText(naturalText, now);
    if (!parsed.ok) {
      return { status: 'error', code: parsed.code };
    }
    remindAt = parsed.date;
    kind = 'natural_language';
  }

  const { error } = await supabase.from('reminders').insert({
    workspace_id: node.workspace_id,
    node_id: node.id,
    user_id: user.id,
    reminder_kind: kind,
    natural_language_input: kind === 'natural_language' ? naturalText : null,
    remind_at: remindAt.toISOString(),
    channels: ['web_push'],
    status: 'pending',
    context_prompt: node.title || null,
  });

  if (error) {
    return { status: 'error', code: 'INSERT_FAILED' };
  }

  revalidatePath(`/ideas/${ideaId}`);
  revalidatePath('/');

  return { status: 'success' };
}

async function updateOwnReminder(
  reminderId: unknown,
  patch: Database['public']['Tables']['reminders']['Update'],
): Promise<boolean> {
  if (typeof reminderId !== 'string' || !isUuid(reminderId)) {
    return false;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return false;
  }

  const { error } = await supabase
    .from('reminders')
    .update(patch)
    .eq('id', reminderId)
    .eq('user_id', user.id);

  if (error) {
    return false;
  }

  revalidatePath('/');
  return true;
}

export async function snoozeReminder(reminderId: unknown, minutes: unknown): Promise<boolean> {
  const snoozeMinutes = normalizeSnoozeMinutes(minutes);
  if (snoozeMinutes === null) {
    return false;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || typeof reminderId !== 'string' || !isUuid(reminderId)) {
    return false;
  }

  const { data } = await supabase
    .from('reminders')
    .select('snooze_count')
    .eq('id', reminderId)
    .eq('user_id', user.id)
    .maybeSingle();

  const currentSnoozes = (data as { snooze_count?: number } | null)?.snooze_count ?? 0;
  const remindAt = new Date(Date.now() + snoozeMinutes * 60 * 1000).toISOString();

  return updateOwnReminder(reminderId, {
    remind_at: remindAt,
    status: 'pending',
    snooze_count: currentSnoozes + 1,
  });
}

export async function dismissReminder(reminderId: unknown): Promise<boolean> {
  return updateOwnReminder(reminderId, { status: 'dismissed' });
}

export async function completeReminder(reminderId: unknown): Promise<boolean> {
  return updateOwnReminder(reminderId, { status: 'completed' });
}

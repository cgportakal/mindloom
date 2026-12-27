import { reportServerError, type ObservabilityContext } from '../observability';

interface SupabaseResultLike {
  data: unknown;
  error: unknown | null;
}

interface SupabaseMutationResult {
  error: unknown | null;
}

function actionLabel(context: ObservabilityContext): string {
  return context.action ?? 'unknown';
}

/**
 * Awaits a server-side Supabase query and turns database/RLS/network errors
 * into visible server failures. Actual null data (for example, no matching
 * row from maybeSingle) is returned unchanged so callers can decide whether
 * that means notFound().
 */
export async function unwrapSupabaseResult<R extends SupabaseResultLike>(
  query: PromiseLike<R>,
  context: ObservabilityContext,
): Promise<R['data']> {
  const result = await query;
  if (result.error) {
    await reportServerError(result.error, context);
    throw new Error(`Supabase query failed: ${actionLabel(context)}`, {
      cause: result.error,
    });
  }
  return result.data;
}

/**
 * Ensures a server-side Supabase write/update succeeds. Errors are reported
 * and surfaced to the nearest error boundary instead of being silently lost.
 */
export async function ensureSupabaseSuccess(
  query: PromiseLike<SupabaseMutationResult>,
  context: ObservabilityContext,
): Promise<void> {
  const { error } = await query;
  if (error) {
    await reportServerError(error, context);
    throw new Error(`Supabase write failed: ${actionLabel(context)}`, { cause: error });
  }
}

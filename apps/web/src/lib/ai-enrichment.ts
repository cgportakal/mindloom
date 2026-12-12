import type { AiLocale } from '@mindloom/ai';
import { isUuid } from './ideas';

/**
 * pgmq visibility timeout. A message stays invisible to other workers for this
 * long; if the worker crashes, the message becomes visible again automatically.
 */
export const AI_ENRICHMENT_VISIBILITY_SECONDS = 90;

/** After this many reads a message is archived instead of retried forever. */
export const AI_ENRICHMENT_MAX_ATTEMPTS = 3;

/** Number of queue messages processed per worker run. */
export const AI_ENRICHMENT_BATCH_SIZE = 5;

export interface AiEnrichmentJob {
  workspaceId: string;
  nodeId: string;
  requestedBy: string | null;
}

export interface EnrichmentNodeSnapshot {
  isVault: boolean;
  allowAiProcessing: boolean;
  contentMd: string;
  hasCompletedAnalysis: boolean;
}

export type EnrichmentSkipReason =
  | 'VAULT'
  | 'AI_OPT_OUT'
  | 'EMPTY_CONTENT'
  | 'ALREADY_ENRICHED';

export type EnrichmentDecision =
  | { process: true }
  | { process: false; reason: EnrichmentSkipReason };

const TERMINAL_GATEWAY_CODES = new Set([
  'AI_BLOCKED',
  'AI_INPUT_EMPTY',
  'AI_INPUT_TOO_LONG',
  'AI_OUTPUT_INVALID',
]);

/**
 * Queue payloads are written by the database trigger. Anything that does not
 * look like a valid job is archived by the worker instead of retried.
 */
export function parseAiEnrichmentJob(raw: unknown): AiEnrichmentJob | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const workspaceId =
    typeof record.workspace_id === 'string' ? record.workspace_id : undefined;
  const nodeId = typeof record.node_id === 'string' ? record.node_id : undefined;
  const requestedBy =
    typeof record.requested_by === 'string' ? record.requested_by : undefined;

  if (!isUuid(workspaceId) || !isUuid(nodeId)) {
    return null;
  }

  return {
    workspaceId,
    nodeId,
    requestedBy: isUuid(requestedBy) ? requestedBy : null,
  };
}

/**
 * Privacy and idempotency gate. The database trigger already filters Vault and
 * opt-out nodes, but the worker re-checks because flags may change between
 * enqueue and processing.
 */
export function enrichDecision(node: EnrichmentNodeSnapshot): EnrichmentDecision {
  if (node.isVault) {
    return { process: false, reason: 'VAULT' };
  }
  if (!node.allowAiProcessing) {
    return { process: false, reason: 'AI_OPT_OUT' };
  }
  if (node.contentMd.trim().length === 0) {
    return { process: false, reason: 'EMPTY_CONTENT' };
  }
  if (node.hasCompletedAnalysis) {
    return { process: false, reason: 'ALREADY_ENRICHED' };
  }
  return { process: true };
}

/** Terminal gateway errors should not be retried; provider/network errors should. */
export function isTerminalGatewayCode(code: string): boolean {
  return TERMINAL_GATEWAY_CODES.has(code);
}

/**
 * `read_ct` is 1 on the first delivery. Messages at the attempt limit are
 * archived so a permanently broken payload cannot loop forever.
 */
export function shouldArchiveAfterRead(readCount: number): boolean {
  return readCount >= AI_ENRICHMENT_MAX_ATTEMPTS;
}

export function normalizeAiLocale(value: unknown): AiLocale {
  return value === 'en' ? 'en' : 'tr';
}

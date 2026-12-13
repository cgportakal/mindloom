import { createHash } from 'node:crypto';
import { isUuid } from './ideas';

/** Embedding sağlayıcı çağrısı genelde kısa; 90 sn yeterli. */
export const EMBEDDING_VISIBILITY_SECONDS = 90;

/** Bu sayıdan sonra mesaj arşivlenir. */
export const EMBEDDING_MAX_ATTEMPTS = 3;

/** Her turda işlenecek düğüm sayısı. */
export const EMBEDDING_BATCH_SIZE = 5;

/** FR-VER-07 varsayılan kosinüs eşiği. */
export const EMBEDDING_SIMILARITY_THRESHOLD = 0.65;

/** Bir düğüm için oluşturulacak en fazla otomatik bağ. */
export const EMBEDDING_MATCH_LIMIT = 5;

/** Embedding'ler gizli türetilmiş veridir; Vault/opt-out düğümler işlenmez. */
export interface EmbeddingNodeSnapshot {
  isVault: boolean;
  allowAiProcessing: boolean;
  contentMd: string;
  title: string;
}

export interface EmbeddingJob {
  workspaceId: string;
  nodeId: string;
  requestedBy: string | null;
}

export type EmbeddingSkipReason =
  | 'VAULT'
  | 'AI_OPT_OUT'
  | 'EMPTY_CONTENT'
  | 'UNCHANGED';

export type EmbeddingDecision =
  | { process: true; sourceText: string; contentHash: string }
  | { process: false; reason: EmbeddingSkipReason };

export interface EmbeddingMatchRow {
  node_id: string;
  similarity: number;
}

export interface NodeLinkRow {
  workspace_id: string;
  source_node_id: string;
  target_node_id: string;
  link_type: 'semantic_auto';
  similarity_score: number;
}

export function parseEmbeddingJob(raw: unknown): EmbeddingJob | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const workspaceId = typeof record.workspace_id === 'string' ? record.workspace_id : undefined;
  const nodeId = typeof record.node_id === 'string' ? record.node_id : undefined;
  const requestedBy = typeof record.requested_by === 'string' ? record.requested_by : undefined;

  if (!isUuid(workspaceId) || !isUuid(nodeId)) {
    return null;
  }

  return {
    workspaceId,
    nodeId,
    requestedBy: isUuid(requestedBy) ? requestedBy : null,
  };
}

/** Başlık + içerik birlikte gömülür; başlık kısa da olsa anlam taşır. */
export function embeddingSourceText(title: string, contentMd: string): string {
  return `${title.trim()}\n\n${contentMd.trim()}`.trim();
}

export function contentHash(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

export function embeddingDecision(
  node: EmbeddingNodeSnapshot,
  existingHash: string | null,
): EmbeddingDecision {
  if (node.isVault) {
    return { process: false, reason: 'VAULT' };
  }
  if (!node.allowAiProcessing) {
    return { process: false, reason: 'AI_OPT_OUT' };
  }

  const sourceText = embeddingSourceText(node.title, node.contentMd);
  if (!sourceText) {
    return { process: false, reason: 'EMPTY_CONTENT' };
  }

  const hash = contentHash(sourceText);
  if (existingHash === hash) {
    return { process: false, reason: 'UNCHANGED' };
  }

  return { process: true, sourceText, contentHash: hash };
}

/**
 * Eşleşmeleri `node_links` satırlarına çevirir. Kendine bağ, eşik altı ve
 * tekrarlanan hedefler ayıklanır.
 */
export function buildSemanticLinkRows(params: {
  workspaceId: string;
  sourceNodeId: string;
  matches: EmbeddingMatchRow[];
  threshold?: number;
  limit?: number;
}): NodeLinkRow[] {
  const threshold = params.threshold ?? EMBEDDING_SIMILARITY_THRESHOLD;
  const limit = params.limit ?? EMBEDDING_MATCH_LIMIT;
  const seen = new Set<string>();
  const rows: NodeLinkRow[] = [];

  for (const match of params.matches) {
    if (rows.length >= limit) {
      break;
    }

    if (!isUuid(match.node_id) || match.node_id === params.sourceNodeId) {
      continue;
    }

    if (!Number.isFinite(match.similarity) || match.similarity < threshold) {
      continue;
    }

    if (seen.has(match.node_id)) {
      continue;
    }

    seen.add(match.node_id);
    rows.push({
      workspace_id: params.workspaceId,
      source_node_id: params.sourceNodeId,
      target_node_id: match.node_id,
      link_type: 'semantic_auto',
      similarity_score: Math.min(1, Math.max(0, match.similarity)),
    });
  }

  return rows;
}

export function isTerminalEmbeddingCode(code: string): boolean {
  return (
    code === 'EMBEDDING_EMPTY_INPUT' || code === 'EMBEDDING_DIMENSION_MISMATCH'
  );
}

export function shouldArchiveEmbeddingAfterRead(readCount: number): boolean {
  return readCount >= EMBEDDING_MAX_ATTEMPTS;
}

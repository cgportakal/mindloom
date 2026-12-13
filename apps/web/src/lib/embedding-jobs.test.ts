import { describe, expect, it } from 'vitest';
import {
  EMBEDDING_MATCH_LIMIT,
  buildSemanticLinkRows,
  contentHash,
  embeddingDecision,
  embeddingSourceText,
  isTerminalEmbeddingCode,
  parseEmbeddingJob,
  shouldArchiveEmbeddingAfterRead,
} from './embedding-jobs';

const workspaceId = '0190a3b4-5c6d-7e8f-9012-3456789abcdf';
const nodeId = '0190a3b4-5c6d-7e8f-9012-3456789abc01';
const otherId = '0190a3b4-5c6d-7e8f-9012-3456789abc02';
const thirdId = '0190a3b4-5c6d-7e8f-9012-3456789abc03';
const requestedBy = '0190a3b4-5c6d-7e8f-9012-3456789abc04';

describe('parseEmbeddingJob', () => {
  it('accepts a well-formed job', () => {
    expect(
      parseEmbeddingJob({ workspace_id: workspaceId, node_id: nodeId, requested_by: requestedBy }),
    ).toEqual({ workspaceId, nodeId, requestedBy });
  });

  it('rejects malformed payloads', () => {
    expect(parseEmbeddingJob(null)).toBeNull();
    expect(parseEmbeddingJob({ workspace_id: workspaceId, node_id: 'nope' })).toBeNull();
  });

  it('treats an unknown requester as null', () => {
    expect(
      parseEmbeddingJob({ workspace_id: workspaceId, node_id: nodeId, requested_by: 'x' })
        ?.requestedBy,
    ).toBeNull();
  });
});

describe('embeddingDecision', () => {
  const node = {
    isVault: false,
    allowAiProcessing: true,
    title: 'Kafe fikri',
    contentMd: 'Kadıköy’de küçük bir kafe açmak istiyorum.',
  };

  it('blocks vault and opted-out nodes', () => {
    expect(embeddingDecision({ ...node, isVault: true }, null)).toEqual({
      process: false,
      reason: 'VAULT',
    });
    expect(embeddingDecision({ ...node, allowAiProcessing: false }, null)).toEqual({
      process: false,
      reason: 'AI_OPT_OUT',
    });
  });

  it('skips empty and unchanged content', () => {
    expect(embeddingDecision({ ...node, title: '', contentMd: '   ' }, null)).toEqual({
      process: false,
      reason: 'EMPTY_CONTENT',
    });

    const sourceText = embeddingSourceText(node.title, node.contentMd);
    expect(embeddingDecision(node, contentHash(sourceText))).toEqual({
      process: false,
      reason: 'UNCHANGED',
    });
  });

  it('processes changed content and returns its hash', () => {
    const decision = embeddingDecision(node, 'old-hash');
    expect(decision.process).toBe(true);
    if (decision.process) {
      expect(decision.contentHash).toBe(
        contentHash(embeddingSourceText(node.title, node.contentMd)),
      );
      expect(decision.sourceText).toContain('Kafe fikri');
    }
  });
});

describe('buildSemanticLinkRows', () => {
  it('filters self links, low similarity, duplicates and respects the limit', () => {
    const rows = buildSemanticLinkRows({
      workspaceId,
      sourceNodeId: nodeId,
      threshold: 0.65,
      matches: [
        { node_id: nodeId, similarity: 0.99 },
        { node_id: otherId, similarity: 0.9 },
        { node_id: otherId, similarity: 0.88 },
        { node_id: thirdId, similarity: 0.2 },
      ],
    });

    expect(rows).toEqual([
      {
        workspace_id: workspaceId,
        source_node_id: nodeId,
        target_node_id: otherId,
        link_type: 'semantic_auto',
        similarity_score: 0.9,
      },
    ]);
  });

  it('clamps similarity and caps the number of links', () => {
    const matches = Array.from({ length: EMBEDDING_MATCH_LIMIT + 3 }, (_, index) => ({
      node_id: `0190a3b4-5c6d-7e8f-9012-3456789abd${String(index).padStart(2, '0')}`,
      similarity: 1.5,
    }));

    const rows = buildSemanticLinkRows({ workspaceId, sourceNodeId: nodeId, matches });
    expect(rows).toHaveLength(EMBEDDING_MATCH_LIMIT);
    expect(rows.every((row) => row.similarity_score === 1)).toBe(true);
  });
});

describe('embedding helpers', () => {
  it('marks terminal codes and attempt limits', () => {
    expect(isTerminalEmbeddingCode('EMBEDDING_EMPTY_INPUT')).toBe(true);
    expect(isTerminalEmbeddingCode('EMBEDDING_HTTP_500')).toBe(false);
    expect(shouldArchiveEmbeddingAfterRead(2)).toBe(false);
    expect(shouldArchiveEmbeddingAfterRead(3)).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import {
  analysisTypeForKind,
  isTerminalMediaErrorCode,
  mediaProcessingDecision,
  parseMediaProcessingJob,
  shouldArchiveMediaAfterRead,
  timelineTextField,
} from './media-processing';

const attachmentId = '0190a3b4-5c6d-7e8f-9012-3456789abcde';
const workspaceId = '0190a3b4-5c6d-7e8f-9012-3456789abcdf';
const nodeId = '0190a3b4-5c6d-7e8f-9012-3456789abc01';
const timelineEntryId = '0190a3b4-5c6d-7e8f-9012-3456789abc02';
const requestedBy = '0190a3b4-5c6d-7e8f-9012-3456789abc03';

function validJob() {
  return {
    attachment_id: attachmentId,
    workspace_id: workspaceId,
    node_id: nodeId,
    timeline_entry_id: timelineEntryId,
    requested_by: requestedBy,
    bucket_id: 'audio-notes',
    storage_path: `${workspaceId}/${nodeId}/voice.m4a`,
    mime_type: 'audio/mp4',
  };
}

describe('parseMediaProcessingJob', () => {
  it('accepts a well-formed job', () => {
    expect(parseMediaProcessingJob(validJob())).toEqual({
      attachmentId,
      workspaceId,
      nodeId,
      timelineEntryId,
      requestedBy,
      bucketId: 'audio-notes',
      storagePath: `${workspaceId}/${nodeId}/voice.m4a`,
      mimeType: 'audio/mp4',
      originalFileName: null,
    });
  });

  it('drops non-media buckets and malformed payloads', () => {
    expect(parseMediaProcessingJob({ ...validJob(), bucket_id: 'exports' })).toBeNull();
    expect(parseMediaProcessingJob({ ...validJob(), node_id: 'not-a-uuid' })).toBeNull();
    expect(parseMediaProcessingJob({ ...validJob(), storage_path: '' })).toBeNull();
    expect(parseMediaProcessingJob(null)).toBeNull();
  });

  it('treats an unknown requester as null', () => {
    const job = parseMediaProcessingJob({ ...validJob(), requested_by: 'nobody' });
    expect(job?.requestedBy).toBeNull();
  });

  it('accepts video captures', () => {
    const job = parseMediaProcessingJob({
      ...validJob(),
      bucket_id: 'video-captures',
      storage_path: `${workspaceId}/${nodeId}/klip.mp4`,
      mime_type: 'video/mp4',
      original_file_name: 'Tatil klibi.mp4',
    });

    expect(job).toMatchObject({
      bucketId: 'video-captures',
      mimeType: 'video/mp4',
      originalFileName: 'Tatil klibi.mp4',
    });
  });

  it('accepts documents and keeps the original file name', () => {
    const job = parseMediaProcessingJob({
      ...validJob(),
      bucket_id: 'documents',
      storage_path: `${workspaceId}/${nodeId}/rapor.pdf`,
      mime_type: 'application/pdf',
      original_file_name: '2026 Raporu.pdf',
    });

    expect(job).toMatchObject({
      bucketId: 'documents',
      mimeType: 'application/pdf',
      originalFileName: '2026 Raporu.pdf',
    });
  });
});

describe('mediaProcessingDecision', () => {
  it('blocks vault and opted-out nodes', () => {
    expect(
      mediaProcessingDecision({ isVault: true, allowAiProcessing: true, alreadyProcessed: false }),
    ).toEqual({ process: false, reason: 'VAULT' });

    expect(
      mediaProcessingDecision({ isVault: false, allowAiProcessing: false, alreadyProcessed: false }),
    ).toEqual({ process: false, reason: 'AI_OPT_OUT' });
  });

  it('skips entries that already have text', () => {
    expect(
      mediaProcessingDecision({ isVault: false, allowAiProcessing: true, alreadyProcessed: true }),
    ).toEqual({ process: false, reason: 'ALREADY_PROCESSED' });
  });

  it('processes eligible nodes', () => {
    expect(
      mediaProcessingDecision({ isVault: false, allowAiProcessing: true, alreadyProcessed: false }),
    ).toEqual({ process: true });
  });
});

describe('media processing helpers', () => {
  it('maps job kinds to timeline columns and analysis types', () => {
    expect(timelineTextField('transcribe')).toBe('transcript_text');
    expect(timelineTextField('ocr')).toBe('ocr_text');
    expect(analysisTypeForKind('transcribe')).toBe('media_transcription');
    expect(analysisTypeForKind('ocr')).toBe('media_ocr');
  });

  it('marks terminal provider codes', () => {
    expect(isTerminalMediaErrorCode('MEDIA_INPUT_TOO_LARGE')).toBe(true);
    expect(isTerminalMediaErrorCode('MEDIA_KIND_MISMATCH')).toBe(true);
    expect(isTerminalMediaErrorCode('MEDIA_PROVIDER_TIMEOUT')).toBe(false);
  });

  it('archives after the attempt limit', () => {
    expect(shouldArchiveMediaAfterRead(1)).toBe(false);
    expect(shouldArchiveMediaAfterRead(3)).toBe(true);
  });
});

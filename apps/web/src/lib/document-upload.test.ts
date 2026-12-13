import { describe, expect, it } from 'vitest';
import {
  MAX_DOCUMENT_UPLOAD_BYTES,
  buildDocumentStoragePath,
  documentMimeForUpload,
  validateDocumentUpload,
} from './document-upload';

describe('documentMimeForUpload', () => {
  it('maps supported MIME types and falls back to the extension', () => {
    expect(documentMimeForUpload('rapor.pdf', 'application/pdf')).toBe('application/pdf');
    expect(
      documentMimeForUpload(
        'rapor.docx',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ),
    ).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect(documentMimeForUpload('tablo.XLSX', 'application/octet-stream')).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(documentMimeForUpload('eski.doc', null)).toBe('application/msword');
    expect(documentMimeForUpload('resim.png', 'image/png')).toBeNull();
  });
});

describe('validateDocumentUpload', () => {
  it('accepts supported documents', () => {
    expect(
      validateDocumentUpload({
        fileName: 'sozlesme.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
      }),
    ).toEqual({ ok: true, mimeType: 'application/pdf', extension: '.pdf' });
  });

  it('rejects oversized and unsupported files', () => {
    expect(
      validateDocumentUpload({
        fileName: 'buyuk.pdf',
        mimeType: 'application/pdf',
        sizeBytes: MAX_DOCUMENT_UPLOAD_BYTES + 1,
      }),
    ).toEqual({ ok: false, code: 'DOCUMENT_TOO_LARGE' });

    expect(
      validateDocumentUpload({
        fileName: 'resim.png',
        mimeType: 'image/png',
        sizeBytes: 1024,
      }),
    ).toEqual({ ok: false, code: 'UNSUPPORTED_DOCUMENT' });
  });
});

describe('buildDocumentStoragePath', () => {
  it('builds the capture path contract', () => {
    expect(
      buildDocumentStoragePath({
        workspaceId: 'ws-1',
        nodeId: 'node-1',
        clientMutationId: 'mutation-1',
        extension: 'PDF',
      }),
    ).toBe('ws-1/node-1/mutation-1.pdf');
  });
});

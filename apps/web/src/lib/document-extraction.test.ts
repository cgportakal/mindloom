import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import {
  MAX_DOCUMENT_BYTES,
  documentKindForMime,
  extractDocumentText,
  normalizeExtractedText,
  renderPdfPageImages,
  truncateExtractedText,
} from './document-extraction';

function buildPdf(text: string): Uint8Array {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${text.length + 60} >>\nstream\nBT /F1 12 Tf 20 100 Td (${text}) Tj ET\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];

  let body = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(body.length);
    body += `${index + 1} 0 obj\n${objects[index]}\nendobj\n`;
  }

  const xrefStart = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    body += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return new TextEncoder().encode(body);
}

async function buildDocx(text: string): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '</Types>',
  );
  zip.file(
    '_rels/.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '</Relationships>',
  );
  zip.file(
    'word/document.xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      `<w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`,
  );

  return new Uint8Array(await zip.generateAsync({ type: 'nodebuffer' }));
}

function buildXlsx(): Uint8Array {
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([
    ['Ürün', 'Adet', 'Fiyat'],
    ['Kahve', 2, 120],
    ['Tatlı', 1, 80],
  ]);
  XLSX.utils.book_append_sheet(workbook, sheet, 'Menü');
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  return new Uint8Array(buffer);
}

describe('documentKindForMime', () => {
  it('maps supported MIME types and legacy formats', () => {
    expect(documentKindForMime('application/pdf')).toBe('pdf');
    expect(
      documentKindForMime(
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ),
    ).toBe('docx');
    expect(documentKindForMime('application/msword')).toBe('legacy_doc');
    expect(documentKindForMime('application/vnd.ms-excel')).toBe('legacy_xls');
    expect(documentKindForMime('application/octet-stream', 'rapor.DOCX')).toBe('docx');
    expect(documentKindForMime('image/png')).toBeNull();
  });
});

describe('normalizeExtractedText', () => {
  it('normalizes line endings and collapses blank lines', () => {
    expect(normalizeExtractedText('a\r\n\r\n\r\nb  \r\n')).toBe('a\n\nb');
  });
});

describe('truncateExtractedText', () => {
  it('marks truncated content', () => {
    const truncated = truncateExtractedText('x'.repeat(50), 10);
    expect(truncated.startsWith('x'.repeat(10))).toBe(true);
    expect(truncated).toContain('kısaltıldı');
  });
});

describe('extractDocumentText', () => {
  it('extracts PDF text', async () => {
    const result = await extractDocumentText(buildPdf('Hello MindLoom'), {
      mimeType: 'application/pdf',
      fileName: 'test.pdf',
    });

    expect(result.kind).toBe('pdf');
    expect(result.text).toContain('Hello MindLoom');
    expect(result.needsOcr).toBe(false);
  });

  it('marks textless PDFs for OCR', async () => {
    const result = await extractDocumentText(buildPdf(''), {
      mimeType: 'application/pdf',
      fileName: 'taranmis.pdf',
    });

    expect(result.kind).toBe('pdf');
    expect(result.text).toBe('');
    expect(result.needsOcr).toBe(true);
  });

  it('extracts DOCX text', async () => {
    const result = await extractDocumentText(await buildDocx('Kadıköy kafe raporu'), {
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      fileName: 'rapor.docx',
    });

    expect(result.kind).toBe('docx');
    expect(result.text).toContain('Kadıköy kafe raporu');
  });

  it('extracts XLSX sheets as text', async () => {
    const result = await extractDocumentText(buildXlsx(), {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      fileName: 'menu.xlsx',
    });

    expect(result.kind).toBe('xlsx');
    expect(result.pageCount).toBe(1);
    expect(result.text).toContain('## Sayfa: Menü');
    expect(result.text).toContain('Kahve');
  });

  it('rejects empty, unsupported and oversized documents', async () => {
    await expect(
      extractDocumentText(new Uint8Array(), { mimeType: 'application/pdf' }),
    ).rejects.toMatchObject({ code: 'EMPTY_DOCUMENT' });

    await expect(
      extractDocumentText(new Uint8Array([1, 2, 3]), { mimeType: 'image/png' }),
    ).rejects.toMatchObject({ code: 'UNSUPPORTED_DOCUMENT' });

    await expect(
      extractDocumentText(new Uint8Array(MAX_DOCUMENT_BYTES + 1), {
        mimeType: 'application/pdf',
      }),
    ).rejects.toMatchObject({ code: 'DOCUMENT_TOO_LARGE' });
  });

  it('reports a missing LibreOffice converter for legacy formats', async () => {
    const previous = process.env.LIBREOFFICE_PATH;
    process.env.LIBREOFFICE_PATH = 'definitely-not-installed-soffice';

    try {
      await expect(
        extractDocumentText(new Uint8Array([1, 2, 3]), {
          mimeType: 'application/msword',
          fileName: 'eski.doc',
        }),
      ).rejects.toMatchObject({ code: 'CONVERTER_MISSING' });
    } finally {
      if (previous === undefined) {
        delete process.env.LIBREOFFICE_PATH;
      } else {
        process.env.LIBREOFFICE_PATH = previous;
      }
    }
  });
});

describe('renderPdfPageImages', () => {
  it('renders PDF pages to PNG buffers for OCR', async () => {
    const pages = await renderPdfPageImages(buildPdf('Taranmis sayfa'), 1);

    expect(pages).toHaveLength(1);
    expect(pages[0].byteLength).toBeGreaterThan(0);
    expect(Array.from(pages[0].slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });
});

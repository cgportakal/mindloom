import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
// pdfjs-dist (pdf-parse) Node calisma zamaninda canvas/DOMMatrix icin bu paketi
// dinamik olarak arar; statik import dosya izleme (nft) tarafindan sunucu
// fonksiyonuna eklenmesini garanti eder.
import '@napi-rs/canvas';
// pdfjs-dist Node calisma zamaninda pdf.worker.mjs dosyasini pdf.mjs'e gore
// dinamik olarak arar; statik import dosya izleme (nft) tarafindan worker
// dosyasinin sunucu fonksiyonuna eklenmesini garanti eder.
import 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import * as XLSX from 'xlsx';

export const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024;
export const MAX_EXTRACTED_CHARS = 200_000;
/** PDF'te bu eşiğin altında anlamlı metin varsa taranmış sayfa OCR'ı devreye girer. */
export const MIN_PDF_TEXT_CHARS = 10;
/** Maliyet disiplini: tek belgede en fazla bu kadar sayfa OCR'lanır. */
export const MAX_OCR_PAGES = 10;

export type DocumentKind = 'pdf' | 'docx' | 'xlsx' | 'legacy_doc' | 'legacy_xls';

export type DocumentErrorCode =
  | 'DOCUMENT_TOO_LARGE'
  | 'UNSUPPORTED_DOCUMENT'
  | 'CONVERTER_MISSING'
  | 'CONVERSION_FAILED'
  | 'PASSWORD_PROTECTED'
  | 'PARSE_FAILED'
  | 'EMPTY_DOCUMENT';

export class DocumentExtractionError extends Error {
  readonly code: DocumentErrorCode;

  constructor(code: DocumentErrorCode) {
    super(code);
    this.name = 'DocumentExtractionError';
    this.code = code;
  }
}

const MIME_KINDS: Record<string, DocumentKind> = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/msword': 'legacy_doc',
  'application/vnd.ms-excel': 'legacy_xls',
};

const EXTENSION_KINDS: Record<string, DocumentKind> = {
  '.pdf': 'pdf',
  '.docx': 'docx',
  '.xlsx': 'xlsx',
  '.doc': 'legacy_doc',
  '.xls': 'legacy_xls',
};

export function documentKindForMime(
  mimeType: string | null | undefined,
  fileName?: string | null,
): DocumentKind | null {
  const normalized = (mimeType ?? '').trim().toLowerCase();
  if (normalized && MIME_KINDS[normalized]) {
    return MIME_KINDS[normalized];
  }

  const extension = path.extname((fileName ?? '').trim().toLowerCase());
  return EXTENSION_KINDS[extension] ?? null;
}

export function isDocumentKind(kind: DocumentKind): boolean {
  return kind === 'pdf' || kind === 'docx' || kind === 'xlsx';
}

function looksPasswordProtected(error: unknown): boolean {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  return message.includes('password') || message.includes('encrypted');
}

export function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/^-- \d+ of \d+ --$/gm, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function truncateExtractedText(
  text: string,
  maxChars: number = MAX_EXTRACTED_CHARS,
): string {
  if (text.length <= maxChars) {
    return text;
  }

  return `${text.slice(0, maxChars).trimEnd()}\n\n[… belge metni kısaltıldı …]`;
}

function ensureSize(bytes: Uint8Array): void {
  if (bytes.byteLength > MAX_DOCUMENT_BYTES) {
    throw new DocumentExtractionError('DOCUMENT_TOO_LARGE');
  }
  if (bytes.byteLength === 0) {
    throw new DocumentExtractionError('EMPTY_DOCUMENT');
  }
}

export function resolveSofficeBinary(
  env: Record<string, string | undefined> = process.env,
  exists: (candidate: string) => boolean = existsSync,
  platform: NodeJS.Platform = process.platform,
): string {
  const explicit = env.LIBREOFFICE_PATH?.trim();
  if (explicit) {
    return explicit;
  }

  if (platform === 'win32') {
    const roots = [
      env.ProgramFiles,
      env['ProgramFiles(x86)'],
      env.LOCALAPPDATA ? path.win32.join(env.LOCALAPPDATA, 'Programs') : undefined,
    ];
    for (const root of roots) {
      if (!root) {
        continue;
      }
      for (const binary of ['soffice.com', 'soffice.exe']) {
        const candidate = path.win32.join(root, 'LibreOffice', 'program', binary);
        if (exists(/*turbopackIgnore: true*/ candidate)) {
          return candidate;
        }
      }
    }
    return 'soffice';
  }

  if (platform === 'darwin') {
    const candidate = '/Applications/LibreOffice.app/Contents/MacOS/soffice';
    if (exists(/*turbopackIgnore: true*/ candidate)) {
      return candidate;
    }
  } else if (platform === 'linux') {
    for (const candidate of [
      '/usr/bin/soffice',
      '/usr/bin/libreoffice',
      '/usr/lib/libreoffice/program/soffice',
    ]) {
      if (exists(/*turbopackIgnore: true*/ candidate)) {
        return candidate;
      }
    }
  }

  return 'soffice';
}

async function runConverter(inputPath: string, targetExtension: string): Promise<string> {
  const outDir = path.dirname(inputPath);
  const binary = resolveSofficeBinary();
  const profileDir = path.join(outDir, 'lo-profile');
  await mkdir(profileDir, { recursive: true });

  return new Promise((resolve, reject) => {
    const child = spawn(
      /*turbopackIgnore: true*/ binary,
      [
        '--headless',
        '--norestore',
        '--convert-to',
        targetExtension,
        '--outdir',
        outDir,
        `-env:UserInstallation=${pathToFileURL(profileDir).href}`,
        inputPath,
      ],
      { windowsHide: true },
    );

    const timer = setTimeout(() => {
      child.kill();
      reject(new DocumentExtractionError('CONVERSION_FAILED'));
    }, 120_000);

    child.on('error', (error) => {
      clearTimeout(timer);
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        reject(new DocumentExtractionError('CONVERTER_MISSING'));
        return;
      }
      reject(new DocumentExtractionError('CONVERSION_FAILED'));
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        reject(new DocumentExtractionError('CONVERSION_FAILED'));
        return;
      }

      const base = path.basename(inputPath, path.extname(inputPath));
      const outputPath = path.join(/*turbopackIgnore: true*/ outDir, `${base}.${targetExtension}`);
      if (!existsSync(/*turbopackIgnore: true*/ outputPath)) {
        reject(new DocumentExtractionError('CONVERSION_FAILED'));
        return;
      }
      resolve(outputPath);
    });
  });
}

async function convertLegacy(
  bytes: Uint8Array,
  kind: 'legacy_doc' | 'legacy_xls',
): Promise<{ data: Uint8Array; convertedKind: 'docx' | 'xlsx' }> {
  const directory = await mkdtemp(path.join(tmpdir(), 'mindloom-doc-'));
  const extension = kind === 'legacy_doc' ? 'doc' : 'xls';
  const inputPath = path.join(directory, `input.${extension}`);

  try {
    await writeFile(inputPath, bytes);
    const target = kind === 'legacy_doc' ? 'docx' : 'xlsx';
    const outputPath = await runConverter(inputPath, target);
    let converted: Buffer;
    try {
      converted = await readFile(outputPath);
    } catch {
      throw new DocumentExtractionError('CONVERSION_FAILED');
    }
    return {
      data: new Uint8Array(converted),
      convertedKind: target,
    };
  } finally {
    await rm(directory, { recursive: true, force: true }).catch(() => undefined);
  }
}

async function extractPdf(bytes: Uint8Array): Promise<{ text: string; pageCount: number | null }> {
  const parser = new PDFParse({ data: bytes });

  try {
    const result = await parser.getText();
    const pageCount =
      typeof (result as { total?: unknown }).total === 'number'
        ? (result as { total: number }).total
        : null;
    return { text: result.text ?? '', pageCount };
  } catch (error) {
    console.error(
      '[document-extraction] pdf_parse_failed',
      error instanceof Error ? error.name : 'unknown',
    );
    if (looksPasswordProtected(error)) {
      throw new DocumentExtractionError('PASSWORD_PROTECTED');
    }
    throw new DocumentExtractionError('PARSE_FAILED');
  } finally {
    await parser.destroy().catch(() => undefined);
  }
}

/**
 * Taranmış PDF sayfalarını OCR için PNG görüntülerine çevirir.
 * Maliyet disiplini için yalnızca ilk `maxPages` sayfa işlenir.
 */
export async function renderPdfPageImages(
  bytes: Uint8Array,
  maxPages: number = MAX_OCR_PAGES,
): Promise<Uint8Array[]> {
  ensureSize(bytes);
  const parser = new PDFParse({ data: bytes });

  try {
    const result = await parser.getScreenshot({
      first: Math.max(1, maxPages),
      scale: 2,
      imageBuffer: true,
      imageDataUrl: false,
    });

    return result.pages.map((page) => page.data).filter((page) => page.byteLength > 0);
  } catch (error) {
    if (looksPasswordProtected(error)) {
      throw new DocumentExtractionError('PASSWORD_PROTECTED');
    }
    throw new DocumentExtractionError('PARSE_FAILED');
  } finally {
    await parser.destroy().catch(() => undefined);
  }
}

async function extractDocx(bytes: Uint8Array): Promise<{ text: string; pageCount: null }> {
  try {
    const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    return { text: result.value ?? '', pageCount: null };
  } catch {
    throw new DocumentExtractionError('PARSE_FAILED');
  }
}

function hasZipHeader(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

function extractXlsx(bytes: Uint8Array): { text: string; pageCount: number | null } {
  if (!hasZipHeader(bytes)) {
    throw new DocumentExtractionError('PARSE_FAILED');
  }

  try {
    const workbook = XLSX.read(Buffer.from(bytes), { type: 'buffer' });
    const parts: string[] = [];

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      if (!sheet) {
        continue;
      }
      const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
      parts.push(`## Sayfa: ${sheetName}`, csv.trim());
    }

    return { text: parts.join('\n\n'), pageCount: workbook.SheetNames.length };
  } catch {
    throw new DocumentExtractionError('PARSE_FAILED');
  }
}

export async function extractDocumentText(
  bytes: Uint8Array,
  params: { mimeType: string; fileName?: string | null },
): Promise<{
  text: string;
  kind: DocumentKind;
  pageCount: number | null;
  needsOcr: boolean;
}> {
  ensureSize(bytes);

  const kind = documentKindForMime(params.mimeType, params.fileName);
  if (!kind) {
    throw new DocumentExtractionError('UNSUPPORTED_DOCUMENT');
  }

  let effectiveKind = kind;
  let data = bytes;

  if (kind === 'legacy_doc' || kind === 'legacy_xls') {
    const converted = await convertLegacy(bytes, kind);
    data = converted.data;
    effectiveKind = converted.convertedKind;
  }

  const extracted =
    effectiveKind === 'pdf'
      ? await extractPdf(data)
      : effectiveKind === 'docx'
        ? await extractDocx(data)
        : extractXlsx(data);

  const text = truncateExtractedText(normalizeExtractedText(extracted.text));
  const needsOcr = kind === 'pdf' && text.length < MIN_PDF_TEXT_CHARS;

  if (!text && !needsOcr) {
    throw new DocumentExtractionError('EMPTY_DOCUMENT');
  }

  return { text, kind, pageCount: extracted.pageCount, needsOcr };
}

#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  BACKUP_FILE_NAMES,
  parseVerifyArgs,
  verifyBackupManifest,
} from './backup-db-lib.mjs';

const args = parseVerifyArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Kullanim: node scripts/verify-backup.mjs <yedek-klasoru>

  manifest.json icindeki dosya boyutlarini ve sha256 ozetlerini dogrular;
  schema dump'inda tablo + RLS, data/roles dump'larinda beklenen markerlari arar.
`);
  process.exit(0);
}

if (args.error || !args.directory) {
  console.error(`[verify-backup] ${args.error ?? 'MISSING_DIRECTORY'}`);
  process.exit(2);
}

const directory = path.resolve(process.cwd(), args.directory);
const manifestPath = path.join(directory, BACKUP_FILE_NAMES.manifest);

if (!existsSync(manifestPath)) {
  console.error(`[verify-backup] manifest bulunamadi: ${manifestPath}`);
  process.exit(1);
}

let manifest;
try {
  manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
} catch {
  console.error('[verify-backup] manifest.json gecerli JSON degil.');
  process.exit(1);
}

const contents = {};
const failures = [];

for (const name of [BACKUP_FILE_NAMES.schema, BACKUP_FILE_NAMES.data, BACKUP_FILE_NAMES.roles]) {
  const filePath = path.join(directory, name);
  if (existsSync(filePath)) {
    contents[name] = readFileSync(filePath);
  }
}

const result = verifyBackupManifest(manifest, contents);

if (!result.ok) {
  for (const problem of result.problems) {
    failures.push(problem);
  }
}

if (failures.length > 0) {
  console.error(`[verify-backup] FAILED: ${failures.join(', ')}`);
  process.exit(1);
}

const fileCount = Array.isArray(manifest.files) ? manifest.files.length : 0;
const totalBytes = Array.isArray(manifest.files)
  ? manifest.files.reduce((sum, entry) => sum + (typeof entry.bytes === 'number' ? entry.bytes : 0), 0)
  : 0;
console.log(
  `[verify-backup] OK target=${manifest.target} files=${fileCount} bytes=${totalBytes} dir=${directory}`,
);

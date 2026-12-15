#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BACKUP_FILE_NAMES,
  buildBackupManifest,
  buildDumpArgs,
  describeBackupFile,
  formatBackupTimestamp,
  parseBackupArgs,
  redactSecrets,
  resolveBackupTarget,
  validateDumpContents,
} from './backup-db-lib.mjs';

const args = parseBackupArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Kullanim: node scripts/backup-db.mjs --local [--out-dir=<klasor>] [--label=<etiket>]
       node scripts/backup-db.mjs [--out-dir=<klasor>] [--label=<etiket>]   # SUPABASE_DB_URL ile uzak

Cikti: <out-dir>/<YYYYMMDDTHHmmssZ>[-label]/ icinde schema.sql, data.sql,
roles.sql ve manifest.json (boyut + sha256). Cikti varsayilan olarak
gitignore kapsamindaki backups/ klasorune yazilir; secret veya baglanti URL'i
manifest'e/loga yazilmaz.

Ortam:
  SUPABASE_DB_URL   Uzak yedek icin Supabase session pooler baglanti adresi.
`);
  process.exit(0);
}

if (args.error) {
  console.error(`[backup-db] ${args.error}`);
  process.exit(2);
}

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '..');
const supabaseCli = path.join(repoRoot, 'node_modules', 'supabase', 'dist', 'supabase.js');
const supabasePackage = path.join(repoRoot, 'node_modules', 'supabase', 'package.json');

if (!existsSync(supabaseCli) || !existsSync(supabasePackage)) {
  console.error('[backup-db] supabase CLI paketi bulunamadi (pnpm install).');
  process.exit(2);
}

const dbUrl = (process.env.SUPABASE_DB_URL ?? '').trim();
let target;
try {
  target = resolveBackupTarget({ target: args.target, dbUrl });
} catch (error) {
  console.error(`[backup-db] ${error instanceof Error ? error.message : 'TARGET_ERROR'}`);
  process.exit(2);
}

const secrets = [dbUrl];
try {
  const parsed = new URL(dbUrl);
  if (parsed.password) {
    secrets.push(parsed.password, decodeURIComponent(parsed.password));
  }
} catch {
  // Yerel hedefte veya gecersiz URL'de ek redaksiyon gerekmez.
}

function readCliVersion() {
  try {
    const parsed = JSON.parse(readFileSync(supabasePackage, 'utf8'));
    return typeof parsed.version === 'string' ? parsed.version : null;
  } catch {
    return null;
  }
}

function readGitCommit() {
  const result = spawnSync('git', ['rev-parse', '--short', 'HEAD'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    return null;
  }
  return result.stdout.trim() || null;
}

function runDump(kind, filePath) {
  const dumpArgs = buildDumpArgs({ target, dbUrl, kind, filePath });
  const result = spawnSync(process.execPath, [supabaseCli, ...dumpArgs], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: process.env,
    maxBuffer: 16 * 1024 * 1024,
  });

  if (result.status !== 0) {
    const detail = redactSecrets(
      [result.error?.message ?? '', result.stderr ?? '', result.stdout ?? ''].join('\n'),
      secrets,
    ).trim();
    console.error(`[backup-db] ${kind} dump basarisiz (exit ${result.status ?? 'null'}).`);
    if (detail) {
      console.error(detail.split('\n').slice(-12).join('\n'));
    }
    process.exit(1);
  }
}

const createdAt = new Date();
const directoryName = `${formatBackupTimestamp(createdAt)}${args.label ? `-${args.label}` : ''}`;
const outputDir = path.resolve(repoRoot, args.outDir, directoryName);

mkdirSync(outputDir, { recursive: true });

const filePaths = {
  schema: path.join(outputDir, BACKUP_FILE_NAMES.schema),
  data: path.join(outputDir, BACKUP_FILE_NAMES.data),
  roles: path.join(outputDir, BACKUP_FILE_NAMES.roles),
};

runDump('schema', filePaths.schema);
runDump('data', filePaths.data);
runDump('roles', filePaths.roles);

const dumps = {
  schema: readFileSync(filePaths.schema, 'utf8'),
  data: readFileSync(filePaths.data, 'utf8'),
  roles: readFileSync(filePaths.roles, 'utf8'),
};

const problems = validateDumpContents(dumps);
if (problems.length > 0) {
  console.error(`[backup-db] dump dogrulamasi basarisiz: ${problems.join(', ')}`);
  process.exit(1);
}

const entries = ['schema', 'data', 'roles'].map((kind) =>
  describeBackupFile(BACKUP_FILE_NAMES[kind], readFileSync(filePaths[kind])),
);

const manifest = buildBackupManifest({
  createdAt: createdAt.toISOString(),
  target,
  gitCommit: readGitCommit(),
  cliVersion: readCliVersion(),
  entries,
});

writeFileSync(
  path.join(outputDir, BACKUP_FILE_NAMES.manifest),
  `${JSON.stringify(manifest, null, 2)}\n`,
  'utf8',
);

console.log(`[backup-db] target=${target} dir=${outputDir}`);
for (const entry of entries) {
  console.log(`[backup-db] ${entry.name} bytes=${entry.bytes} sha256=${entry.sha256}`);
}
console.log(`[backup-db] manifest=${path.join(outputDir, BACKUP_FILE_NAMES.manifest)}`);
console.log('[backup-db] OK');

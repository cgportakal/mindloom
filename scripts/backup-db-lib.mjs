import { createHash } from 'node:crypto';

export const BACKUP_FORMAT_VERSION = 1;

export const BACKUP_FILE_NAMES = {
  schema: 'schema.sql',
  data: 'data.sql',
  roles: 'roles.sql',
  manifest: 'manifest.json',
};

export const REQUIRED_BACKUP_FILES = [
  BACKUP_FILE_NAMES.schema,
  BACKUP_FILE_NAMES.data,
  BACKUP_FILE_NAMES.roles,
];

/**
 * @param {Date} [date]
 * @returns {string}
 */
export function formatBackupTimestamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  const day = `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
  const time = `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
  return `${day}T${time}`;
}

/**
 * @param {string[]} argv
 * @returns {{ target: 'local' | 'remote' | null, outDir: string, label: string, help: boolean, error: string | null }}
 */
export function parseBackupArgs(argv) {
  let target = null;
  let outDir = 'backups';
  let label = '';
  let help = false;
  let error = null;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg === '--local') {
      if (target === 'remote') {
        error = 'CONFLICTING_TARGETS';
        break;
      }
      target = 'local';
    } else if (arg === '--remote') {
      if (target === 'local') {
        error = 'CONFLICTING_TARGETS';
        break;
      }
      target = 'remote';
    } else if (arg === '--out-dir' || arg === '--label') {
      const value = argv[index + 1];
      if (!value) {
        error = `MISSING_VALUE: ${arg}`;
        break;
      }
      if (arg === '--out-dir') {
        outDir = value;
      } else {
        label = value;
      }
      index += 1;
    } else if (arg.startsWith('--out-dir=')) {
      outDir = arg.slice('--out-dir='.length);
    } else if (arg.startsWith('--label=')) {
      label = arg.slice('--label='.length);
    } else {
      error = `UNKNOWN_ARG: ${arg}`;
      break;
    }
  }

  return {
    target,
    outDir: outDir.trim() || 'backups',
    label: label
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, ''),
    help,
    error,
  };
}

/**
 * @param {{ target: 'local' | 'remote', dbUrl?: string }} target
 * @returns {'local' | 'remote'}
 */
export function resolveBackupTarget({ target, dbUrl }) {
  if (target === 'local') {
    return 'local';
  }

  if (target === 'remote' || (dbUrl ?? '').trim()) {
    if (!(dbUrl ?? '').trim()) {
      throw new Error('SUPABASE_DB_URL_MISSING');
    }
    return 'remote';
  }

  throw new Error('BACKUP_TARGET_REQUIRED: pass --local or set SUPABASE_DB_URL');
}

/**
 * @param {string} kind
 * @returns {string[]}
 */
function dumpKindFlags(kind) {
  switch (kind) {
    case 'schema':
      return [];
    case 'data':
      return ['--data-only', '--use-copy', '--schema', 'public'];
    case 'roles':
      return ['--role-only'];
    default:
      throw new Error(`UNKNOWN_DUMP_KIND: ${kind}`);
  }
}

/**
 * @param {{ target: 'local' | 'remote', dbUrl?: string, kind: 'schema' | 'data' | 'roles', filePath: string }} params
 * @returns {string[]}
 */
export function buildDumpArgs({ target, dbUrl, kind, filePath }) {
  const args = ['db', 'dump', ...dumpKindFlags(kind)];
  if (target === 'remote') {
    if (!(dbUrl ?? '').trim()) {
      throw new Error('SUPABASE_DB_URL_MISSING');
    }
    args.push(`--remote=${dbUrl.trim()}`);
  }
  args.push('-f', filePath);
  return args;
}

/**
 * @param {string | Buffer} content
 * @returns {string}
 */
export function sha256Hex(content) {
  return createHash('sha256').update(content).digest('hex');
}

/**
 * @param {string} name
 * @param {string | Buffer} content
 * @returns {{ name: string, bytes: number, sha256: string }}
 */
export function describeBackupFile(name, content) {
  const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
  return {
    name,
    bytes: buffer.length,
    sha256: sha256Hex(buffer),
  };
}

/**
 * @param {{ createdAt: string, target: 'local' | 'remote', gitCommit?: string | null, cliVersion?: string | null, entries: Array<{ name: string, bytes: number, sha256: string }> }} params
 * @returns {Record<string, unknown>}
 */
export function buildBackupManifest({
  createdAt,
  target,
  gitCommit = null,
  cliVersion = null,
  entries,
}) {
  return {
    format_version: BACKUP_FORMAT_VERSION,
    created_at: createdAt,
    target,
    git_commit: gitCommit || null,
    supabase_cli_version: cliVersion || null,
    files: entries.map((entry) => ({
      name: entry.name,
      bytes: entry.bytes,
      sha256: entry.sha256,
    })),
  };
}

/**
 * @param {{ schema: string, data: string, roles: string }} dumps
 * @returns {string[]}
 */
export function validateDumpContents({ schema, data, roles }) {
  const problems = [];

  if (!schema.includes('CREATE TABLE')) {
    problems.push('SCHEMA_DUMP_MISSING_TABLES');
  }
  if (!schema.includes('ROW LEVEL SECURITY')) {
    problems.push('SCHEMA_DUMP_MISSING_RLS');
  }
  if (!data.includes('PostgreSQL database dump')) {
    problems.push('DATA_DUMP_INVALID');
  }
  if (!/ALTER ROLE|CREATE ROLE/.test(roles)) {
    problems.push('ROLES_DUMP_INVALID');
  }

  return problems;
}

/**
 * @param {string} text
 * @param {string[]} [secrets]
 * @returns {string}
 */
export function redactSecrets(text, secrets = []) {
  let output = String(text ?? '');

  for (const secret of secrets) {
    const value = (secret ?? '').trim();
    if (value.length >= 4) {
      output = output.split(value).join('[redacted]');
    }
  }

  return output
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, 'postgresql://[redacted]')
    .replace(/password=[^\s&"']+/gi, 'password=[redacted]');
}

/**
 * @param {string[]} argv
 * @returns {{ directory: string, help: boolean, error: string | null }}
 */
export function parseVerifyArgs(argv) {
  let directory = '';
  let help = false;
  let error = null;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg.startsWith('-')) {
      error = `UNKNOWN_ARG: ${arg}`;
      break;
    } else if (!directory) {
      directory = arg;
    } else {
      error = 'UNEXPECTED_ARGUMENT';
      break;
    }
  }

  return { directory, help, error };
}

/**
 * @param {unknown} manifest
 * @param {Record<string, Buffer>} contents
 * @returns {{ ok: boolean, problems: string[] }}
 */
export function verifyBackupManifest(manifest, contents) {
  const problems = [];

  if (typeof manifest !== 'object' || manifest === null || Array.isArray(manifest)) {
    return { ok: false, problems: ['MANIFEST_INVALID'] };
  }

  const record = /** @type {Record<string, unknown>} */ (manifest);
  if (record.format_version !== BACKUP_FORMAT_VERSION) {
    problems.push('MANIFEST_FORMAT_VERSION_UNSUPPORTED');
  }
  if (record.target !== 'local' && record.target !== 'remote') {
    problems.push('MANIFEST_TARGET_INVALID');
  }
  if (!Array.isArray(record.files)) {
    return { ok: false, problems: [...problems, 'MANIFEST_FILES_INVALID'] };
  }

  const listed = new Set();
  for (const rawEntry of record.files) {
    if (typeof rawEntry !== 'object' || rawEntry === null || Array.isArray(rawEntry)) {
      problems.push('MANIFEST_ENTRY_INVALID');
      continue;
    }

    const entry = /** @type {Record<string, unknown>} */ (rawEntry);
    if (typeof entry.name !== 'string' || !entry.name || entry.name !== entry.name.split(/[\\/]/).pop()) {
      problems.push('MANIFEST_FILE_NAME_INVALID');
      continue;
    }
    listed.add(entry.name);

    const content = contents[entry.name];
    if (!content) {
      problems.push(`MISSING_FILE: ${entry.name}`);
      continue;
    }
    if (typeof entry.bytes !== 'number' || entry.bytes !== content.length) {
      problems.push(`SIZE_MISMATCH: ${entry.name}`);
    }
    if (typeof entry.sha256 !== 'string' || entry.sha256 !== sha256Hex(content)) {
      problems.push(`HASH_MISMATCH: ${entry.name}`);
    }
  }

  for (const required of REQUIRED_BACKUP_FILES) {
    if (!listed.has(required)) {
      problems.push(`MANIFEST_MISSING_FILE_ENTRY: ${required}`);
    }
  }

  const decode = (name) => contents[name]?.toString('utf8') ?? '';
  if (contents.schema && contents.data && contents.roles) {
    problems.push(
      ...validateDumpContents({
        schema: decode(BACKUP_FILE_NAMES.schema),
        data: decode(BACKUP_FILE_NAMES.data),
        roles: decode(BACKUP_FILE_NAMES.roles),
      }),
    );
  }

  return { ok: problems.length === 0, problems };
}

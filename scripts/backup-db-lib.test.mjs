import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BACKUP_FILE_NAMES,
  BACKUP_FORMAT_VERSION,
  buildBackupManifest,
  buildDumpArgs,
  describeBackupFile,
  formatBackupTimestamp,
  parseBackupArgs,
  parseVerifyArgs,
  redactSecrets,
  resolveBackupTarget,
  validateDumpContents,
  verifyBackupManifest,
} from './backup-db-lib.mjs';

test('formatBackupTimestamp produces sortable UTC names', () => {
  assert.equal(
    formatBackupTimestamp(new Date('2026-12-15T08:09:10.000Z')),
    '20261215T080910Z',
  );
});

test('parseBackupArgs handles target, out-dir and label', () => {
  assert.deepEqual(parseBackupArgs(['--local', '--out-dir', 'tmp/out', '--label', 'nightly run!']), {
    target: 'local',
    outDir: 'tmp/out',
    label: 'nightly-run',
    help: false,
    error: null,
  });
  assert.equal(parseBackupArgs(['--out-dir=backups']).outDir, 'backups');
  assert.equal(parseBackupArgs(['--label=before-migration']).label, 'before-migration');
  assert.equal(parseBackupArgs(['--local', '--remote']).error, 'CONFLICTING_TARGETS');
  assert.equal(parseBackupArgs(['--nope']).error, 'UNKNOWN_ARG: --nope');
  assert.equal(parseBackupArgs(['--out-dir']).error, 'MISSING_VALUE: --out-dir');
});

test('resolveBackupTarget selects local or remote and requires credentials', () => {
  assert.equal(resolveBackupTarget({ target: 'local', dbUrl: 'postgres://secret' }), 'local');
  assert.equal(resolveBackupTarget({ target: null, dbUrl: 'postgres://secret' }), 'remote');
  assert.equal(resolveBackupTarget({ target: 'remote', dbUrl: 'postgres://secret' }), 'remote');
  assert.throws(() => resolveBackupTarget({ target: null }), /BACKUP_TARGET_REQUIRED/);
  assert.throws(() => resolveBackupTarget({ target: 'remote' }), /SUPABASE_DB_URL_MISSING/);
});

test('buildDumpArgs builds local and remote dump commands', () => {
  assert.deepEqual(
    buildDumpArgs({ target: 'local', kind: 'schema', filePath: 'C:/tmp/schema.sql' }),
    ['db', 'dump', '-f', 'C:/tmp/schema.sql'],
  );
  assert.deepEqual(
    buildDumpArgs({ target: 'local', kind: 'data', filePath: 'data.sql' }),
    ['db', 'dump', '--data-only', '--use-copy', '--schema', 'public', '-f', 'data.sql'],
  );
  assert.deepEqual(
    buildDumpArgs({
      target: 'remote',
      dbUrl: 'postgres://user:pass@host:5432/postgres',
      kind: 'data',
      filePath: 'data.sql',
    }),
    [
      'db',
      'dump',
      '--data-only',
      '--use-copy',
      '--schema',
      'public',
      '--remote=postgres://user:pass@host:5432/postgres',
      '-f',
      'data.sql',
    ],
  );
  assert.deepEqual(
    buildDumpArgs({
      target: 'remote',
      dbUrl: 'postgres://user:pass@host:5432/postgres',
      kind: 'roles',
      filePath: 'roles.sql',
    }),
    [
      'db',
      'dump',
      '--role-only',
      '--remote=postgres://user:pass@host:5432/postgres',
      '-f',
      'roles.sql',
    ],
  );
  assert.throws(
    () => buildDumpArgs({ target: 'remote', kind: 'schema', filePath: 's.sql' }),
    /SUPABASE_DB_URL_MISSING/,
  );
});

test('describeBackupFile and buildBackupManifest compute hashes without secrets', () => {
  const entry = describeBackupFile('schema.sql', 'CREATE TABLE x();');
  assert.equal(entry.name, 'schema.sql');
  assert.equal(entry.bytes, Buffer.byteLength('CREATE TABLE x();'));
  assert.match(entry.sha256, /^[0-9a-f]{64}$/);

  const manifest = buildBackupManifest({
    createdAt: '2026-12-15T08:09:10.000Z',
    target: 'remote',
    gitCommit: 'abc1234',
    cliVersion: '3.5.0',
    entries: [entry],
  });
  assert.equal(manifest.format_version, BACKUP_FORMAT_VERSION);
  assert.equal(manifest.target, 'remote');
  assert.equal(manifest.git_commit, 'abc1234');
  assert.deepEqual(manifest.files, [
    { name: 'schema.sql', bytes: entry.bytes, sha256: entry.sha256 },
  ]);
});

test('redactSecrets masks connection urls, passwords and explicit values', () => {
  const output = redactSecrets(
    'failed postgresql://user:supersecret@db.example.com:5432/postgres?password=abc123 secret-token',
    ['secret-token', 'supersecret'],
  );
  assert.equal(output.includes('supersecret'), false);
  assert.equal(output.includes('secret-token'), false);
  assert.equal(output.includes('abc123'), false);
  assert.match(output, /\[redacted\]/);
});

test('validateDumpContents requires tables, RLS, data dump and roles', () => {
  assert.deepEqual(
    validateDumpContents({
      schema: 'CREATE TABLE t(); ALTER TABLE t ENABLE ROW LEVEL SECURITY;',
      data: '-- PostgreSQL database dump',
      roles: 'ALTER ROLE anon SET statement_timeout = 0;',
    }),
    [],
  );
  assert.deepEqual(
    validateDumpContents({ schema: 'select 1;', data: '', roles: '' }),
    [
      'SCHEMA_DUMP_MISSING_TABLES',
      'SCHEMA_DUMP_MISSING_RLS',
      'DATA_DUMP_INVALID',
      'ROLES_DUMP_INVALID',
    ],
  );
});

test('parseVerifyArgs accepts a single backup directory', () => {
  assert.deepEqual(parseVerifyArgs(['backups/20261215T080910Z']), {
    directory: 'backups/20261215T080910Z',
    help: false,
    error: null,
  });
  assert.equal(parseVerifyArgs(['--bad']).error, 'UNKNOWN_ARG: --bad');
  assert.equal(parseVerifyArgs(['a', 'b']).error, 'UNEXPECTED_ARGUMENT');
});

test('verifyBackupManifest checks hashes, required entries and content markers', () => {
  const files = {
    [BACKUP_FILE_NAMES.schema]: Buffer.from(
      'CREATE TABLE t(); ALTER TABLE t ENABLE ROW LEVEL SECURITY;',
    ),
    [BACKUP_FILE_NAMES.data]: Buffer.from('-- PostgreSQL database dump\nCOPY t FROM stdin;'),
    [BACKUP_FILE_NAMES.roles]: Buffer.from('ALTER ROLE anon SET statement_timeout = 0;'),
  };
  const manifest = buildBackupManifest({
    createdAt: '2026-12-15T08:09:10.000Z',
    target: 'local',
    entries: Object.entries(files).map(([name, content]) =>
      describeBackupFile(name, content),
    ),
  });

  assert.deepEqual(verifyBackupManifest(manifest, files), { ok: true, problems: [] });

  const tampered = {
    ...files,
    [BACKUP_FILE_NAMES.data]: Buffer.from('-- PostgreSQL database dump\nTAMPERED'),
  };
  const result = verifyBackupManifest(manifest, tampered);
  assert.equal(result.ok, false);
  assert.ok(result.problems.some((item) => item.startsWith('SIZE_MISMATCH') || item.startsWith('HASH_MISMATCH')));

  const missing = verifyBackupManifest(manifest, {
    [BACKUP_FILE_NAMES.schema]: files[BACKUP_FILE_NAMES.schema],
  });
  assert.equal(missing.ok, false);
  assert.ok(missing.problems.includes('MISSING_FILE: data.sql'));

  assert.deepEqual(verifyBackupManifest(null, files).problems, ['MANIFEST_INVALID']);
});

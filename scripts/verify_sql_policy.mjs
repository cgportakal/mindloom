#!/usr/bin/env node
/**
 * MindLoom SQL policy verifier.
 *
 * This is a static guard for the database rules declared in AGENTS.md:
 * - every public table has RLS enabled and at least one policy,
 * - every UPDATE policy has both USING and WITH CHECK,
 * - public views use security_invoker = true,
 * - auth.role() is never used,
 * - SECURITY DEFINER functions live in the private schema, pin search_path,
 *   and check auth.uid() unless they are explicitly allow-listed auth triggers.
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const repoRoot = process.cwd();
const migrationDir = path.join(repoRoot, 'supabase', 'migrations');
const authTriggerAllowlist = new Set(['handle_new_auth_user']);
const errors = [];
const checks = [];

function fail(file, message) {
  errors.push(`${file}: ${message}`);
}

function readSqlFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...readSqlFiles(fullPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.sql')) {
      files.push(fullPath);
    }
  }

  return files;
}

if (!fs.existsSync(migrationDir)) {
  console.error('supabase/migrations directory was not found.');
  process.exit(1);
}

const sqlFiles = readSqlFiles(migrationDir);
if (sqlFiles.length === 0) {
  console.error('No SQL migration files found under supabase/migrations.');
  process.exit(1);
}

const allText = sqlFiles
  .map((file) => fs.readFileSync(file, 'utf8'))
  .join('\n\n');

// Build the final policy set by replaying CREATE and DROP POLICY statements in
// migration order. A policy replaced by a later migration must not be checked.
const finalPolicies = new Map();
const dropPolicyPattern = /drop\s+policy\s+(?:if\s+exists\s+)?(?:"([^"]+)"|([a-z_][a-z0-9_]*))\s+on\s+public\.([a-z_][a-z0-9_]*)/gi;
const createPolicyPattern = /create\s+policy\s+(?:"([^"]+)"|([a-z_][a-z0-9_]*))\s+on\s+public\.([a-z_][a-z0-9_]*)([\s\S]*?);/gi;

for (const file of sqlFiles) {
  const text = fs.readFileSync(file, 'utf8');

  for (const match of text.matchAll(dropPolicyPattern)) {
    const policyName = (match[1] ?? match[2]).toLowerCase();
    const tableName = match[3].toLowerCase();
    finalPolicies.delete(`${tableName}.${policyName}`);
  }

  for (const match of text.matchAll(createPolicyPattern)) {
    const policyName = (match[1] ?? match[2]).toLowerCase();
    const tableName = match[3].toLowerCase();
    finalPolicies.set(`${tableName}.${policyName}`, {
      tableName,
      statement: match[0],
    });
  }
}

// Replay storage.objects policies separately because their schema is storage,
// not public. Final policies must use MindLoom's node/user-aware helpers.
const finalStoragePolicies = new Map();
const dropStoragePolicyPattern = /drop\s+policy\s+(?:if\s+exists\s+)?(?:"([^"]+)"|([a-z_][a-z0-9_]*))\s+on\s+storage\.objects/gi;
const createStoragePolicyPattern = /create\s+policy\s+(?:"([^"]+)"|([a-z_][a-z0-9_]*))\s+on\s+storage\.objects([\s\S]*?);/gi;

for (const file of sqlFiles) {
  const text = fs.readFileSync(file, 'utf8');

  for (const match of text.matchAll(dropStoragePolicyPattern)) {
    finalStoragePolicies.delete((match[1] ?? match[2]).toLowerCase());
  }

  for (const match of text.matchAll(createStoragePolicyPattern)) {
    finalStoragePolicies.set((match[1] ?? match[2]).toLowerCase(), match[0]);
  }
}

// Replay table constraints so later migrations can safely replace an earlier
// constraint. The verifier checks the final constraint set, not old history.
const finalConstraints = new Map();
const dropConstraintPattern = /alter\s+table\s+public\.([a-z_][a-z0-9_]*)\s+drop\s+constraint\s+(?:if\s+exists\s+)?([a-z_][a-z0-9_]*)/gi;
const addConstraintPattern = /alter\s+table\s+public\.([a-z_][a-z0-9_]*)\s+add\s+constraint\s+([a-z_][a-z0-9_]*)\s+([\s\S]*?);/gi;

for (const file of sqlFiles) {
  const text = fs.readFileSync(file, 'utf8');

  for (const match of text.matchAll(dropConstraintPattern)) {
    finalConstraints.delete(match[2].toLowerCase());
  }

  for (const match of text.matchAll(addConstraintPattern)) {
    finalConstraints.set(match[2].toLowerCase(), {
      tableName: match[1].toLowerCase(),
      statement: match[0],
    });
  }
}

// 1. Public tables must have RLS enabled and at least one policy.
const tablePattern = /create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z_][a-z0-9_]*)/gi;
const tableNames = new Set();
for (const match of allText.matchAll(tablePattern)) {
  tableNames.add(match[1].toLowerCase());
}

const rlsPattern = /alter\s+table\s+public\.([a-z_][a-z0-9_]*)\s+enable\s+row\s+level\s+security/gi;
const rlsTables = new Set();
for (const match of allText.matchAll(rlsPattern)) {
  rlsTables.add(match[1].toLowerCase());
}

for (const tableName of tableNames) {
  if (!rlsTables.has(tableName)) {
    fail('schema', `public.${tableName} is missing ENABLE ROW LEVEL SECURITY.`);
  }

  const hasPolicy = [...finalPolicies.values()].some((policy) => policy.tableName === tableName);
  if (!hasPolicy) {
    fail('schema', `public.${tableName} has RLS enabled but no final policy.`);
  }
}
checks.push(`Checked RLS coverage for ${tableNames.size} public tables.`);

// 2. Deprecated auth.role() must never appear.
if (/auth\.role\s*\(/i.test(allText)) {
  fail('schema', 'Deprecated auth.role() usage found. Use TO authenticated instead.');
}
checks.push('Checked that auth.role() is not used.');

// 3. UPDATE policies require USING and WITH CHECK; policies must name a role.
const vaultChildPolicyRequirements = {
  node_branches: {
    read: 'can_read_mind_node_in_workspace',
    write: 'can_write_mind_node_in_workspace',
  },
  node_versions: {
    read: 'can_read_mind_node_in_workspace',
    write: 'can_write_mind_node_in_workspace',
  },
  timeline_entries: {
    read: 'can_read_mind_node_in_workspace',
    write: 'can_write_mind_node_in_workspace',
  },
  attachments: {
    read: 'can_read_mind_node_in_workspace',
    write: 'can_write_mind_node_in_workspace',
  },
  node_embeddings: {
    read: 'can_read_mind_node_in_workspace',
    write: 'can_write_mind_node_in_workspace',
  },
  node_links: {
    read: 'can_read_node_link_in_workspace',
    write: 'can_write_node_link_in_workspace',
  },
  ai_sessions: {
    read: 'can_read_mind_node_in_workspace',
    write: 'can_write_mind_node_in_workspace',
  },
  ai_analyses: {
    read: 'can_read_mind_node_in_workspace',
    write: 'can_write_mind_node_in_workspace',
  },
  media_items: {
    read: 'can_read_mind_node_in_workspace',
    write: 'can_write_mind_node_in_workspace',
  },
  media_highlights: {
    read: 'can_read_media_highlight_in_workspace',
    write: 'can_write_media_highlight_in_workspace',
  },
  attachment_highlights: {
    read: 'can_read_attachment_highlight_in_workspace',
    write: 'can_write_attachment_highlight_in_workspace',
  },
  project_tasks: {
    read: 'can_read_mind_node_in_workspace',
    write: 'can_write_mind_node_in_workspace',
  },
};
let policyCount = 0;
let vaultChildPolicyCount = 0;
for (const policy of finalPolicies.values()) {
  const statement = policy.statement;
  const tableName = policy.tableName;
  policyCount += 1;

  if (!/\bto\s+(?:authenticated|anon)\b/i.test(statement)) {
    fail('schema', `Policy on public.${tableName} must use TO authenticated or TO anon.`);
  }

  if (/for\s+update\b/i.test(statement)) {
    if (!/\busing\b/i.test(statement)) {
      fail('schema', `UPDATE policy on public.${tableName} is missing USING.`);
    }
    if (!/\bwith\s+check\b/i.test(statement)) {
      fail('schema', `UPDATE policy on public.${tableName} is missing WITH CHECK.`);
    }
  }

  const vaultRequirement = vaultChildPolicyRequirements[tableName];
  if (vaultRequirement) {
    vaultChildPolicyCount += 1;
    if (/for\s+select\b/i.test(statement) && !statement.includes(vaultRequirement.read)) {
      fail(
        'schema',
        `SELECT policy on public.${tableName} must use private.${vaultRequirement.read} for Vault-safe parent access.`,
      );
    }
    if (
      /for\s+(?:insert|update|delete)\b/i.test(statement) &&
      !statement.includes(vaultRequirement.write)
    ) {
      fail(
        'schema',
        `Write policy on public.${tableName} must use private.${vaultRequirement.write} for Vault-safe parent access.`,
      );
    }
  }
}
checks.push(`Checked ${policyCount} policies for UPDATE safety and role targeting.`);
checks.push(`Checked Vault parent access on ${vaultChildPolicyCount} child-table policies.`);

// 3.1 Storage policies must use node/user-aware authorization helpers.
for (const [policyName, statement] of finalStoragePolicies.entries()) {
  if (!/\bto\s+(?:authenticated|anon)\b/i.test(statement)) {
    fail('storage', `Policy ${policyName} on storage.objects must use TO authenticated or TO anon.`);
  }

  if (/for\s+select\b/i.test(statement)) {
    if (
      !statement.includes('can_read_storage_capture') &&
      !statement.includes('can_read_storage_export')
    ) {
      fail('storage', `SELECT policy ${policyName} on storage.objects must use node/user-aware read helpers.`);
    }
  }

  if (/for\s+(?:insert|update|delete)\b/i.test(statement)) {
    if (
      !statement.includes('can_write_storage_capture') &&
      !statement.includes('can_write_storage_export')
    ) {
      fail('storage', `Write policy ${policyName} on storage.objects must use node/user-aware write helpers.`);
    }
  }
}
checks.push(`Checked ${finalStoragePolicies.size} final storage.objects policies.`);

// 3.2 Append-only history and server-only billing columns must stay protected.
const appendOnlyTables = new Set(['node_versions', 'timeline_entries', 'ai_analyses']);
for (const policy of finalPolicies.values()) {
  if (!appendOnlyTables.has(policy.tableName)) {
    continue;
  }
  if (/for\s+update\b/i.test(policy.statement)) {
    fail('schema', `Append-only table public.${policy.tableName} must not have an UPDATE policy.`);
  }
  if (/for\s+delete\b/i.test(policy.statement)) {
    fail('schema', `Append-only table public.${policy.tableName} must not have a DELETE policy.`);
  }
}

for (const policy of finalPolicies.values()) {
  if (policy.tableName === 'external_identities' && /for\s+update\b/i.test(policy.statement)) {
    fail('schema', 'public.external_identities must not expose an UPDATE policy to authenticated.');
  }
  if (
    policy.tableName === 'external_identity_link_challenges' &&
    /for\s+(?:insert|update|delete)\b/i.test(policy.statement)
  ) {
    fail('schema', 'public.external_identity_link_challenges must remain server-writable only.');
  }
}

const requiredSecurityGrantPatterns = [
  {
    pattern: /revoke\s+insert\s+on\s+public\.workspaces\s+from\s+authenticated/i,
    description: 'authenticated must not insert arbitrary workspace entitlement columns',
  },
  {
    pattern: /revoke\s+update\s+on\s+public\.workspaces\s+from\s+authenticated/i,
    description: 'authenticated must not update arbitrary workspace columns',
  },
  {
    pattern:
      /grant\s+insert\s*\(\s*owner_id[\s\S]*?default_ai_enabled\s*\)\s+on\s+public\.workspaces\s+to\s+authenticated/i,
    description: 'workspace inserts must be limited to safe columns',
  },
  {
    pattern:
      /grant\s+update\s*\(\s*name[\s\S]*?default_ai_enabled\s*\)\s+on\s+public\.workspaces\s+to\s+authenticated/i,
    description: 'workspace updates must be limited to safe columns',
  },
  {
    pattern:
      /alter\s+table\s+public\.ai_analyses\s+alter\s+column\s+provider_model\s+set\s+default\s+'pending_worker'/i,
    description: 'AI request rows must default provider_model without client input',
  },
  {
    pattern:
      /revoke\s+insert\s*,\s*update\s*,\s*delete\s+on\s+public\.ai_analyses\s+from\s+authenticated/i,
    description: 'authenticated must not mutate arbitrary AI ledger columns',
  },
  {
    pattern:
      /grant\s+insert\s*\(\s*workspace_id[\s\S]*?analysis_type\s*\)\s+on\s+public\.ai_analyses\s+to\s+authenticated/i,
    description: 'AI analysis inserts must be limited to request columns',
  },
  {
    pattern: /revoke\s+update\s*,\s*delete\s+on\s+public\.node_versions\s+from\s+authenticated/i,
    description: 'node_versions must be append-only for authenticated',
  },
  {
    pattern: /revoke\s+update\s*,\s*delete\s+on\s+public\.timeline_entries\s+from\s+authenticated/i,
    description: 'timeline_entries must be append-only for authenticated',
  },
  {
    pattern: /revoke\s+insert\s*,\s*update\s+on\s+public\.external_identities\s+from\s+authenticated/i,
    description: 'authenticated must not verify or mutate external identities directly',
  },
  {
    pattern:
      /grant\s+insert\s*\(\s*workspace_id[\s\S]*?external_username\s*\)\s+on\s+public\.external_identities\s+to\s+authenticated/i,
    description: 'external identity inserts must exclude verification columns',
  },
  {
    pattern:
      /revoke\s+all\s+on\s+public\.external_identity_link_challenges\s+from\s+public\s*,\s*anon\s*,\s*authenticated/i,
    description: 'linking challenges must not be client-writable',
  },
  {
    pattern:
      /grant\s+select\s*\(\s*id[\s\S]*?created_at\s*\)\s+on\s+public\.external_identity_link_challenges\s+to\s+authenticated/i,
    description: 'linking challenge reads must exclude challenge_code_hash',
  },
  {
    pattern:
      /alter\s+default\s+privileges\s+for\s+role\s+postgres\s+in\s+schema\s+public\s+revoke\s+select\s*,\s*insert\s*,\s*update\s*,\s*delete\s+on\s+tables\s+from\s+authenticated/i,
    description: 'authenticated must not receive implicit default table DML',
  },
  {
    pattern:
      /alter\s+default\s+privileges\s+for\s+role\s+postgres\s+in\s+schema\s+public\s+revoke\s+usage\s*,\s*select\s+on\s+sequences\s+from\s+authenticated/i,
    description: 'authenticated must not receive implicit default sequence privileges',
  },
  {
    pattern:
      /revoke\s+select\s*,\s*insert\s*,\s*update\s*,\s*delete\s+on\s+public\.user_ai_credentials\s+from\s+public\s*,\s*anon\s*,\s*authenticated/i,
    description: 'user_ai_credentials table-level grants must be removed before safe column grants',
  },
  {
    pattern:
      /grant\s+select\s*\(\s*id[\s\S]*?masked_hint[\s\S]*?updated_at\s*\)\s+on\s+public\.user_ai_credentials\s+to\s+authenticated/i,
    description: 'user_ai_credentials must expose explicit safe columns only',
  },
  {
    pattern:
      /create\s+or\s+replace\s+function\s+public\.save_ai_credential\s*\(\s*p_workspace_id\s+uuid/i,
    description: 'BYOK save RPC must require an explicit workspace id',
  },
  {
    pattern:
      /create\s+or\s+replace\s+function\s+public\.delete_ai_credential\s*\(\s*p_workspace_id\s+uuid/i,
    description: 'BYOK delete RPC must require an explicit workspace id',
  },
];
for (const requirement of requiredSecurityGrantPatterns) {
  if (!requirement.pattern.test(allText)) {
    fail('schema', `Missing required protection: ${requirement.description}.`);
  }
}

// Default privileges must end in a revocation for authenticated, not a grant.
const defaultAuthenticatedGrantPattern =
  /alter\s+default\s+privileges[^;]*?grant[^;]*?to\s+[^;]*\bauthenticated\b[^;]*;/gi;
const defaultAuthenticatedRevokePattern =
  /alter\s+default\s+privileges[^;]*?revoke[^;]*?from\s+[^;]*\bauthenticated\b[^;]*;/gi;
const lastDefaultGrant = [...allText.matchAll(defaultAuthenticatedGrantPattern)].at(-1);
const lastDefaultRevoke = [...allText.matchAll(defaultAuthenticatedRevokePattern)].at(-1);
if (lastDefaultGrant && (!lastDefaultRevoke || lastDefaultRevoke.index < lastDefaultGrant.index)) {
  fail('schema', 'Final default privileges must not grant privileges to authenticated.');
}

// BYOK SELECT/UPDATE/DELETE policies must be scoped to created_by = auth.uid().
const credentialPolicies = [...finalPolicies.values()].filter(
  (policy) => policy.tableName === 'user_ai_credentials',
);
if (
  !credentialPolicies.some(
    (policy) =>
      /for\s+select\b/i.test(policy.statement) &&
      /created_by\s*=\s*\(\s*select\s+auth\.uid\(\)\s*\)/i.test(policy.statement),
  )
) {
  fail('schema', 'user_ai_credentials SELECT policy must scope rows to created_by = (select auth.uid()).');
}
for (const policy of credentialPolicies) {
  if (
    /for\s+(?:insert|update|delete)\b/i.test(policy.statement) &&
    !/created_by\s*=\s*\(\s*select\s+auth\.uid\(\)\s*\)/i.test(policy.statement)
  ) {
    fail('schema', 'user_ai_credentials write policies must be scoped to created_by = (select auth.uid()).');
  }
}
for (const match of allText.matchAll(
  /grant\s+select\s*\(([^)]*)\)\s+on\s+public\.user_ai_credentials\s+to\s+authenticated/gi,
)) {
  if (/\bvault_secret_id\b/i.test(match[1])) {
    fail('schema', 'user_ai_credentials column grant must not include vault_secret_id.');
  }
}
checks.push('Checked append-only history and server-only entitlement protections.');
checks.push('Checked BYOK person-scoped RLS, safe column grants and explicit workspace RPCs.');

// 3.3 Cross-reference integrity constraints must remain in the final schema.
const requiredCrossReferenceConstraints = new Set([
  'mind_nodes_id_workspace_key',
  'node_branches_id_node_workspace_key',
  'node_versions_id_node_workspace_key',
  'node_versions_id_node_workspace_branch_key',
  'timeline_entries_id_node_workspace_key',
  'timeline_entries_node_client_mutation_key',
  'media_items_node_workspace_key',
  'node_branches_node_workspace_fkey',
  'node_branches_forked_version_node_workspace_fkey',
  'node_branches_head_version_branch_fkey',
  'mind_nodes_active_branch_node_workspace_fkey',
  'node_versions_node_workspace_fkey',
  'node_versions_branch_node_workspace_fkey',
  'node_versions_parent_node_workspace_fkey',
  'timeline_entries_node_workspace_fkey',
  'timeline_entries_branch_node_workspace_fkey',
  'timeline_entries_synthesized_version_node_workspace_fkey',
  'attachments_node_workspace_fkey',
  'attachments_timeline_node_workspace_fkey',
  'node_embeddings_node_workspace_fkey',
  'node_links_source_node_workspace_fkey',
  'node_links_target_node_workspace_fkey',
  'ai_sessions_node_workspace_fkey',
  'ai_sessions_branch_node_workspace_fkey',
  'ai_analyses_node_workspace_fkey',
  'ai_analyses_branch_node_workspace_fkey',
  'media_items_node_workspace_fkey',
  'media_highlights_media_node_workspace_fkey',
  'media_highlights_linked_idea_workspace_fkey',
  'project_tasks_node_workspace_fkey',
  'project_tasks_branch_node_workspace_fkey',
  'reminders_node_workspace_fkey',
  'capture_inbox_resulting_node_workspace_fkey',
]);
for (const constraintName of requiredCrossReferenceConstraints) {
  if (!finalConstraints.has(constraintName)) {
    fail('schema', `Missing final cross-reference integrity constraint: ${constraintName}.`);
  }
}
checks.push(`Checked ${requiredCrossReferenceConstraints.size} cross-reference integrity constraints.`);

if (
  !/alter\s+table\s+public\.timeline_entries\s+add\s+column\s+client_mutation_id\s+text/i.test(
    allText,
  )
) {
  fail('schema', 'timeline_entries.client_mutation_id must exist for capture idempotency.');
}
checks.push('Checked timeline capture idempotency column.');

// pgvector operators live in the extension schema. Functions that pin
// search_path must use OPERATOR(public.<=>), otherwise Postgres cannot resolve
// the cosine-distance operator at migration time.
const unqualifiedVectorOperatorPattern = /(?<!OPERATOR\(public\.)<=>/;
if (unqualifiedVectorOperatorPattern.test(allText)) {
  fail(
    'schema',
    'Unqualified pgvector <=> operator found. Use OPERATOR(public.<=>) in functions with set search_path = \'\'.',
  );
}
checks.push('Checked pgvector operators are schema-qualified.');

// 3.4 The M02 pgTAP role matrix must stay present and structurally complete.
// Runtime execution still requires a local Supabase stack; this check protects
// against accidental deletion or an unbalanced test plan.
const roleMatrixTestPath = path.join(repoRoot, 'supabase', 'tests', 'm02_rls_role_matrix_test.sql');
if (!fs.existsSync(roleMatrixTestPath)) {
  fail('tests', 'supabase/tests/m02_rls_role_matrix_test.sql is missing.');
} else {
  const roleMatrixTest = fs.readFileSync(roleMatrixTestPath, 'utf8');
  const roleMatrixTestCount = (roleMatrixTest.match(/^SELECT (?:ok|results_eq)\(/gm) ?? []).length;

  if (!/SELECT\s+plan\(55\)/i.test(roleMatrixTest)) {
    fail('tests', 'M02 role matrix must declare SELECT plan(55).');
  }
  if (roleMatrixTestCount !== 55) {
    fail('tests', `M02 role matrix must contain 55 pgTAP assertions; found ${roleMatrixTestCount}.`);
  }
  if (!/SELECT\s+\*\s+FROM\s+finish\(\)/i.test(roleMatrixTest)) {
    fail('tests', 'M02 role matrix must call pgTAP finish().');
  }
  if (!/^ROLLBACK;$/im.test(roleMatrixTest)) {
    fail('tests', 'M02 role matrix must roll back its transaction.');
  }

  const requiredRoleMatrixSnippets = [
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'storage.objects',
    'external_identity_link_challenges',
    'attachment_highlights',
    'has_table_privilege(\'authenticated\', \'public.node_versions\', \'UPDATE\')',
    'has_column_privilege(\'authenticated\', \'public.workspaces\', \'plan_tier\', \'UPDATE\')',
  ];
  for (const snippet of requiredRoleMatrixSnippets) {
    if (!roleMatrixTest.includes(snippet)) {
      fail('tests', `M02 role matrix is missing required coverage snippet: ${snippet}.`);
    }
  }
  checks.push('Checked M02 pgTAP role matrix structure and coverage markers.');
}

// 3.5 Every SQL file under supabase/tests must be a real pgTAP suite. Ad-hoc
// smoke checks belong in supabase/checks and must run with `supabase db query`.
const testsDirectory = path.join(repoRoot, 'supabase', 'tests');
if (!fs.existsSync(testsDirectory)) {
  fail('tests', 'supabase/tests directory is missing.');
} else {
  const testFiles = fs
    .readdirSync(testsDirectory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.sql'));

  for (const entry of testFiles) {
    const testText = fs.readFileSync(path.join(testsDirectory, entry.name), 'utf8');
    if (!/SELECT\s+plan\(\d+\)/i.test(testText)) {
      fail('tests', `supabase/tests/${entry.name} must declare a pgTAP plan.`);
    }
    if (!/SELECT\s+\*\s+FROM\s+finish\(\)/i.test(testText)) {
      fail('tests', `supabase/tests/${entry.name} must call pgTAP finish().`);
    }
  }
  checks.push(`Checked that all ${testFiles.length} files under supabase/tests are pgTAP suites.`);
}

const smokeCheckPath = path.join(repoRoot, 'supabase', 'checks', 'rls_and_schema_smoke_test.sql');
if (!fs.existsSync(smokeCheckPath)) {
  fail('tests', 'supabase/checks/rls_and_schema_smoke_test.sql is missing.');
} else {
  const smokeCheck = fs.readFileSync(smokeCheckPath, 'utf8');
  if (!smokeCheck.includes('BEGIN;') && !smokeCheck.includes('begin;')) {
    fail('tests', 'Schema smoke check must run inside a transaction.');
  }
  if (!/select\s+plan\(1\)/i.test(smokeCheck)) {
    fail('tests', 'Schema smoke check must declare a single-test pgTAP plan.');
  }
  if (!/select\s+ok\(/i.test(smokeCheck)) {
    fail('tests', 'Schema smoke check must emit a pgTAP assertion.');
  }
  if (!/SELECT\s+\*\s+FROM\s+finish\(\)/i.test(smokeCheck)) {
    fail('tests', 'Schema smoke check must call pgTAP finish().');
  }
  if (!/^ROLLBACK;$/im.test(smokeCheck)) {
    fail('tests', 'Schema smoke check must roll back its transaction.');
  }
  checks.push('Checked schema smoke check is pgTAP-compatible and rollback-safe.');
}

// 4. Public views must use security_invoker = true.
const viewPattern = /create\s+(?:or\s+replace\s+)?view\s+public\.([a-z_][a-z0-9_]*)\b/gi;
const viewNames = [];
for (const match of allText.matchAll(viewPattern)) {
  const viewName = match[1].toLowerCase();
  viewNames.push(viewName);
  const end = Math.min(match.index + match[0].length + 500, allText.length);
  const declaration = allText.slice(match.index, end);
  if (!/with\s*\(\s*security_invoker\s*=\s*true\s*\)/i.test(declaration)) {
    fail('schema', `public.${viewName} is missing WITH (security_invoker = true).`);
  }
}
checks.push(`Checked security_invoker for ${viewNames.length} public views.`);

// 5. SECURITY DEFINER functions must stay private, pin search_path, and check auth.uid().
const functionPattern = /create\s+(?:or\s+replace\s+)?function\s+(?:(public|private)\.([a-z_][a-z0-9_]*))\s*\([^)]*\)\s*returns[\s\S]*?\$\$[\s\S]*?\$\$/gi;
let securityDefinerCount = 0;
for (const match of allText.matchAll(functionPattern)) {
  const schemaName = (match[1] ?? '').toLowerCase();
  const functionName = match[2].toLowerCase();
  const declaration = match[0];

  if (!/security\s+definer/i.test(declaration)) {
    continue;
  }

  securityDefinerCount += 1;

  if (schemaName !== 'private') {
    fail('schema', `SECURITY DEFINER function ${schemaName}.${functionName} must live in the private schema.`);
  }
  if (!/set\s+search_path\s*=\s*''/i.test(declaration)) {
    fail('schema', `SECURITY DEFINER function ${schemaName}.${functionName} must pin search_path to an empty string.`);
  }

  const revokePattern = new RegExp(
    `revoke\\s+execute\\s+on\\s+function\\s+${schemaName}\\.${functionName}\\b[\\s\\S]*?from\\s+public`,
    'i',
  );
  if (!revokePattern.test(allText)) {
    fail('schema', `SECURITY DEFINER function ${schemaName}.${functionName} must revoke PUBLIC execute access.`);
  }

  if (!authTriggerAllowlist.has(functionName) && !/\(select\s+auth\.uid\(\)\)/i.test(declaration)) {
    fail('schema', `SECURITY DEFINER function ${schemaName}.${functionName} must verify (select auth.uid()).`);
  }
}
checks.push(`Checked ${securityDefinerCount} SECURITY DEFINER functions.`);

if (errors.length > 0) {
  console.error(`SQL policy verification failed with ${errors.length} error(s):\n`);
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log('SQL policy verification passed.');
for (const check of checks) {
  console.log(`- ${check}`);
}

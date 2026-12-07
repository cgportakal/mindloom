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

  const policyPattern = new RegExp(
    `create\\s+policy\\s+(?:"[^"]+"|[a-z_][a-z0-9_]*)\\s+on\\s+public\\.${tableName}\\b`,
    'i',
  );
  if (!policyPattern.test(allText)) {
    fail('schema', `public.${tableName} has RLS enabled but no policy.`);
  }
}
checks.push(`Checked RLS coverage for ${tableNames.size} public tables.`);

// 2. Deprecated auth.role() must never appear.
if (/auth\.role\s*\(/i.test(allText)) {
  fail('schema', 'Deprecated auth.role() usage found. Use TO authenticated instead.');
}
checks.push('Checked that auth.role() is not used.');

// 3. UPDATE policies require USING and WITH CHECK; policies must name a role.
const policyPattern = /create\s+policy\s+(?:"[^"]+"|[a-z_][a-z0-9_]*)\s+on\s+public\.([a-z_][a-z0-9_]*)[\s\S]*?;/gi;
let policyCount = 0;
for (const match of allText.matchAll(policyPattern)) {
  const statement = match[0];
  const tableName = match[1].toLowerCase();
  policyCount += 1;

  if (!/for\s+update\b/i.test(statement)) {
    continue;
  }

  if (!/\busing\b/i.test(statement)) {
    fail('schema', `UPDATE policy on public.${tableName} is missing USING.`);
  }
  if (!/\bwith\s+check\b/i.test(statement)) {
    fail('schema', `UPDATE policy on public.${tableName} is missing WITH CHECK.`);
  }
  if (!/\bto\s+(?:authenticated|anon)\b/i.test(statement)) {
    fail('schema', `Policy on public.${tableName} must use TO authenticated or TO anon.`);
  }
}
checks.push(`Checked ${policyCount} policies for UPDATE safety and role targeting.`);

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

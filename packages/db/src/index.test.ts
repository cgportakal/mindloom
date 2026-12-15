import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { PUBLIC_TABLES, type MindNodeSummary, type PublicTableName } from './index';

function collectMigrationTables(): Set<string> {
  const migrationsDir = fileURLToPath(new URL('../../../supabase/migrations', import.meta.url));
  const tables = new Set<string>();

  for (const fileName of readdirSync(migrationsDir).filter((name) => name.endsWith('.sql'))) {
    const sql = readFileSync(join(migrationsDir, fileName), 'utf8');
    const pattern = /create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z0-9_]+)/gi;
    for (const match of sql.matchAll(pattern)) {
      const tableName = match[1];
      if (tableName) {
        tables.add(tableName.toLowerCase());
      }
    }
  }

  return tables;
}

describe('PUBLIC_TABLES', () => {
  it('contains unique snake_case table names', () => {
    expect(PUBLIC_TABLES.length).toBeGreaterThan(0);
    expect(new Set(PUBLIC_TABLES).size).toBe(PUBLIC_TABLES.length);
    for (const table of PUBLIC_TABLES) {
      expect(table).toMatch(/^[a-z][a-z0-9_]*$/);
    }
  });

  it('covers the core multi-tenant workspace tables', () => {
    expect(PUBLIC_TABLES).toEqual(
      expect.arrayContaining([
        'profiles',
        'workspaces',
        'workspace_members',
        'mind_nodes',
        'timeline_entries',
        'node_branches',
        'node_versions',
      ]),
    );
  });

  it('is backed by public table definitions in Supabase migrations', () => {
    const migrationTables = collectMigrationTables();

    expect(migrationTables.size).toBeGreaterThan(10);
    expect(migrationTables.has('mind_nodes')).toBe(true);
    for (const table of PUBLIC_TABLES) {
      expect(migrationTables.has(table), `missing migration for ${table}`).toBe(true);
    }
  });

  it('keeps the exported table name type in sync with the tuple', () => {
    expectTypeOf<PublicTableName>().toEqualTypeOf<(typeof PUBLIC_TABLES)[number]>();
    expectTypeOf<PublicTableName>().toMatchTypeOf<string>();
  });
});

describe('MindNodeSummary', () => {
  it('accepts the fields consumed by web idea and media lists', () => {
    const summary = {
      id: '018f0000-0000-7000-8000-000000000001',
      title: 'Sabah rutini',
      current_content_md: 'Odaklanma notları',
      stage: 'seed',
      created_at: '2026-12-16T00:00:00.000Z',
    } satisfies MindNodeSummary;

    expect(summary.stage).toBe('seed');
    expectTypeOf<keyof MindNodeSummary>().toEqualTypeOf<
      'id' | 'title' | 'current_content_md' | 'stage' | 'created_at'
    >();
  });
});

export * from './database.types';

export const PUBLIC_TABLES = [
  'profiles',
  'workspaces',
  'workspace_members',
  'mind_nodes',
  'timeline_entries',
  'node_branches',
  'node_versions',
] as const;

export type PublicTableName = (typeof PUBLIC_TABLES)[number];

export interface MindNodeSummary {
  id: string;
  title: string;
  current_content_md: string;
  stage: string;
  created_at: string;
}

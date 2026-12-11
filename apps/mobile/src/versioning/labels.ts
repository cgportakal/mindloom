import type { Messages } from '@mindloom/shared';

export function versionLabel(versionNumber: number): string {
  return `v${versionNumber}`;
}

export function authorKindLabel(authorKind: string, messages: Messages): string {
  if (authorKind === 'ai_synthesis') {
    return messages.versionAuthorAi;
  }

  if (authorKind === 'rollback') {
    return messages.versionAuthorRollback;
  }

  return messages.versionAuthorUser;
}

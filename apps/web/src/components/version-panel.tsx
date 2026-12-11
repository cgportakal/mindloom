'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import type { Messages } from '@mindloom/shared';
import {
  rollbackIdeaVersion,
  type VersionActionState,
} from '../app/ideas/[id]/version-actions';
import { versionLabel } from '../lib/versioning';

const initialState: VersionActionState = { status: 'idle' };

export interface VersionItem {
  id: string;
  version_number: number;
  author_kind: string;
  change_summary: string | null;
  created_at: string;
}

function authorLabel(authorKind: string, messages: Messages): string {
  if (authorKind === 'ai_synthesis') {
    return messages.versionAuthorAi;
  }

  if (authorKind === 'rollback') {
    return messages.versionAuthorRollback;
  }

  return messages.versionAuthorUser;
}

export function VersionPanel({
  ideaId,
  versions,
  headVersionId,
  messages,
  dateLocale,
}: {
  ideaId: string;
  versions: VersionItem[];
  headVersionId: string | null;
  messages: Messages;
  dateLocale: string;
}) {
  const [state, formAction, pending] = useActionState(rollbackIdeaVersion, initialState);

  const errorMessage =
    state.status === 'error'
      ? state.code === 'NOT_FOUND'
        ? messages.versionRestoreNotFound
        : state.code === 'UNAUTHENTICATED'
          ? messages.versionAuthRequired
          : messages.versionRestoreFailed
      : null;

  return (
    <section className="panel version-panel">
      <div className="panel-heading">
        <h2 className="panel-title">{messages.versionsTitle}</h2>
        <span className="status">{versions.length}</span>
      </div>

      {state.status === 'success' ? (
        <span className="status status-success">{messages.versionRestored}</span>
      ) : null}
      {errorMessage ? <span className="status status-error">{errorMessage}</span> : null}

      {versions.length === 0 ? (
        <p className="status">{messages.versionsEmpty}</p>
      ) : (
        <ul className="version-list">
          {versions.map((version) => {
            const isHead = version.id === headVersionId;

            return (
              <li className="version-item" key={version.id}>
                <div className="version-meta">
                  <strong>{versionLabel(version.version_number)}</strong>
                  <span className="status">{authorLabel(version.author_kind, messages)}</span>
                  <time dateTime={version.created_at}>
                    {new Date(version.created_at).toLocaleString(dateLocale)}
                  </time>
                  {isHead ? <span className="version-badge">{messages.versionCurrent}</span> : null}
                </div>

                <div className="version-summary">
                  {version.change_summary?.trim() || messages.versionSummaryFallback}
                </div>

                <div className="version-actions">
                  <Link
                    className="status"
                    href={`/ideas/${ideaId}/versions/${version.id}`}
                  >
                    {messages.diffCompare}
                  </Link>
                  {isHead ? null : (
                    <form action={formAction} className="version-actions">
                      <input type="hidden" name="ideaId" value={ideaId} />
                      <input type="hidden" name="versionId" value={version.id} />
                      <button className="button button-secondary" type="submit" disabled={pending}>
                        {pending ? messages.versionRestoring : messages.versionRestore}
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

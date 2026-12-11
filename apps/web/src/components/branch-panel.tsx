'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import type { Messages } from '@mindloom/shared';
import {
  forkIdeaBranch,
  switchIdeaBranch,
  type BranchActionState,
} from '../app/ideas/[id]/branch-actions';
import { versionLabel } from '../lib/versioning';

const initialState: BranchActionState = { status: 'idle' };

export interface BranchItem {
  id: string;
  name: string;
  display_title: string;
  hypothesis_note: string | null;
  status: string;
  forked_from_version_id: string | null;
}

export interface BranchVersionOption {
  id: string;
  version_number: number;
}

function statusLabel(status: string, messages: Messages): string {
  if (status === 'merged') {
    return messages.branchStatusMerged;
  }

  if (status === 'abandoned') {
    return messages.branchStatusAbandoned;
  }

  return messages.branchStatusActive;
}

function actionErrorMessage(code: string | undefined, messages: Messages): string {
  switch (code) {
    case 'INVALID_NAME':
      return messages.branchInvalidName;
    case 'NAME_TOO_LONG':
    case 'INVALID_TITLE':
    case 'TITLE_TOO_LONG':
    case 'HYPOTHESIS_TOO_LONG':
      return messages.branchInvalid;
    case 'NAME_TAKEN':
      return messages.branchNameTaken;
    case 'NOT_FOUND':
      return messages.branchNotFound;
    case 'BRANCH_INACTIVE':
      return messages.branchInactive;
    case 'UNAUTHENTICATED':
      return messages.versionAuthRequired;
    default:
      return messages.branchActionFailed;
  }
}

export function BranchPanel({
  ideaId,
  branches,
  activeBranchId,
  versionOptions,
  messages,
}: {
  ideaId: string;
  branches: BranchItem[];
  activeBranchId: string | null;
  versionOptions: BranchVersionOption[];
  messages: Messages;
}) {
  const [forkState, forkAction, forkPending] = useActionState(forkIdeaBranch, initialState);
  const [switchState, switchAction, switchPending] = useActionState(
    switchIdeaBranch,
    initialState,
  );

  const versionNumbers = new Map(versionOptions.map((version) => [version.id, version.version_number]));
  const defaultVersionId = versionOptions[0]?.id ?? '';

  return (
    <section className="panel branch-panel">
      <div className="panel-heading">
        <h2 className="panel-title">{messages.branchesTitle}</h2>
        <span className="status">{branches.length}</span>
      </div>

      {switchState.status === 'success' ? (
        <span className="status status-success">{messages.branchSwitched}</span>
      ) : null}
      {switchState.status === 'error' ? (
        <span className="status status-error">
          {actionErrorMessage(switchState.code, messages)}
        </span>
      ) : null}

      {branches.length === 0 ? (
        <p className="status">{messages.branchesEmpty}</p>
      ) : (
        <ul className="branch-list">
          {branches.map((branch) => {
            const isActive = branch.id === activeBranchId;
            const forkedNumber = branch.forked_from_version_id
              ? versionNumbers.get(branch.forked_from_version_id)
              : undefined;

            return (
              <li className="branch-item" key={branch.id}>
                <div className="branch-meta">
                  <strong>{branch.display_title}</strong>
                  <code className="branch-name">{branch.name}</code>
                  <span className={`branch-badge branch-${branch.status}`}>
                    {statusLabel(branch.status, messages)}
                  </span>
                  {isActive ? (
                    <span className="version-badge">{messages.branchActiveLabel}</span>
                  ) : null}
                </div>

                {branch.hypothesis_note ? (
                  <p className="version-summary">{branch.hypothesis_note}</p>
                ) : null}

                {forkedNumber ? (
                  <span className="status">
                    {messages.branchForkedFrom} {versionLabel(forkedNumber)}
                  </span>
                ) : null}

                {!isActive && branch.status === 'active' ? (
                  <div className="version-actions">
                    <Link
                      className="status"
                      href={`/ideas/${ideaId}/merge?source=${branch.id}`}
                    >
                      {messages.mergeBranchLink}
                    </Link>
                    <form action={switchAction} className="version-actions">
                      <input type="hidden" name="ideaId" value={ideaId} />
                      <input type="hidden" name="branchId" value={branch.id} />
                      <button
                        className="button button-secondary"
                        type="submit"
                        disabled={switchPending}
                      >
                        {switchPending ? messages.branchSwitching : messages.branchSwitch}
                      </button>
                    </form>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <form className="branch-form" action={forkAction}>
        <input type="hidden" name="ideaId" value={ideaId} />

        <h3 className="panel-title">{messages.branchNewTitle}</h3>

        <label className="status" htmlFor="branch-name">
          {messages.branchNameLabel}
        </label>
        <input
          id="branch-name"
          className="input"
          name="name"
          placeholder={messages.branchNamePlaceholder}
        />

        <label className="status" htmlFor="branch-title">
          {messages.branchDisplayTitleLabel}
        </label>
        <input id="branch-title" className="input" name="displayTitle" />

        <label className="status" htmlFor="branch-hypothesis">
          {messages.branchHypothesisLabel}
        </label>
        <textarea id="branch-hypothesis" className="textarea" name="hypothesis" />

        <label className="status" htmlFor="branch-source">
          {messages.branchSourceVersion}
        </label>
        <select
          id="branch-source"
          className="input"
          name="fromVersionId"
          defaultValue={defaultVersionId}
        >
          {versionOptions.map((version) => (
            <option key={version.id} value={version.id}>
              {versionLabel(version.version_number)}
            </option>
          ))}
        </select>

        {forkState.status === 'success' ? (
          <span className="status status-success">{messages.branchCreated}</span>
        ) : null}
        {forkState.status === 'error' ? (
          <span className="status status-error">
            {actionErrorMessage(forkState.code, messages)}
          </span>
        ) : null}

        <div className="version-actions">
          <button
            className="button"
            type="submit"
            disabled={forkPending || versionOptions.length === 0}
          >
            {forkPending ? messages.branchCreating : messages.branchCreate}
          </button>
        </div>
      </form>
    </section>
  );
}

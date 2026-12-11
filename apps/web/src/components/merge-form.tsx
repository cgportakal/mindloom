'use client';

import { useActionState } from 'react';
import type { Messages } from '@mindloom/shared';
import {
  mergeIdeaBranch,
  type MergeActionState,
} from '../app/ideas/[id]/merge-actions';
import type { MergeConflict } from '../lib/merge';

const initialState: MergeActionState = { status: 'idle' };

function errorMessage(code: string | undefined, messages: Messages): string {
  switch (code) {
    case 'CONFLICT_CHOICE_REQUIRED':
      return messages.mergeChoiceRequired;
    case 'SOURCE_NOT_ACTIVE':
      return messages.mergeNotActive;
    case 'SAME_BRANCH':
      return messages.mergeSameBranch;
    case 'NOT_FOUND':
      return messages.branchNotFound;
    case 'UNAUTHENTICATED':
      return messages.versionAuthRequired;
    default:
      return messages.mergeFailed;
  }
}

export function MergeForm({
  ideaId,
  sourceBranchId,
  conflicts,
  messages,
}: {
  ideaId: string;
  sourceBranchId: string;
  conflicts: MergeConflict[];
  messages: Messages;
}) {
  const [state, formAction, pending] = useActionState(mergeIdeaBranch, initialState);

  return (
    <form className="merge-form" action={formAction}>
      <input type="hidden" name="ideaId" value={ideaId} />
      <input type="hidden" name="sourceBranchId" value={sourceBranchId} />

      {conflicts.length === 0 ? (
        <p className="status">{messages.mergeCleanHint}</p>
      ) : (
        <>
          <h2 className="panel-title">{messages.mergeConflictsTitle}</h2>
          {conflicts.map((conflict) => (
            <fieldset className="merge-conflict" key={conflict.index}>
              <legend className="status">
                {messages.mergeConflictLabel} {conflict.index + 1}
              </legend>

              <label className="merge-option">
                <input
                  type="radio"
                  name={`conflict-${conflict.index}`}
                  value="ours"
                  defaultChecked
                />
                <span>{messages.mergeOurs}</span>
              </label>
              <pre className="merge-pre merge-ours">
                {conflict.ours.join('\n') || ' '}
              </pre>

              <label className="merge-option">
                <input
                  type="radio"
                  name={`conflict-${conflict.index}`}
                  value="theirs"
                />
                <span>{messages.mergeTheirs}</span>
              </label>
              <pre className="merge-pre merge-theirs">
                {conflict.theirs.join('\n') || ' '}
              </pre>
            </fieldset>
          ))}
        </>
      )}

      {state.status === 'success' ? (
        <span className="status status-success">{messages.mergeDone}</span>
      ) : null}
      {state.status === 'error' ? (
        <span className="status status-error">{errorMessage(state.code, messages)}</span>
      ) : null}

      <div className="version-actions">
        <button className="button" type="submit" disabled={pending}>
          {pending ? messages.mergeRunning : messages.mergeConfirm}
        </button>
      </div>
    </form>
  );
}

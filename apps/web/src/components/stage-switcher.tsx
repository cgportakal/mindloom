'use client';

import { useActionState } from 'react';
import type { Messages } from '@mindloom/shared';
import { updateIdeaStage } from '../app/ideas/[id]/actions';
import { IDEA_STAGES, stageLabel } from '../lib/ideas';
import type { StageActionState } from '../lib/stage-change';

const initialState: StageActionState = { status: 'idle' };

export function StageSwitcher({
  ideaId,
  currentStage,
  messages,
}: {
  ideaId: string;
  currentStage: string;
  messages: Messages;
}) {
  const [state, formAction, pending] = useActionState(updateIdeaStage, initialState);

  return (
    <form className="stage-switcher" action={formAction} aria-label={messages.stageUpdateLabel}>
      <input type="hidden" name="ideaId" value={ideaId} />

      {IDEA_STAGES.map((stage) => {
        const isCurrent = stage === currentStage;

        return (
          <button
            key={stage}
            type="submit"
            name="stage"
            value={stage}
            className={`filter-chip stage-action${isCurrent ? ' active' : ''}`}
            disabled={pending || isCurrent}
            aria-pressed={isCurrent}
          >
            {stageLabel(stage, messages) ?? stage}
          </button>
        );
      })}

      {pending ? <span className="status">{messages.stageUpdating}</span> : null}
      {!pending && state.status === 'error' ? (
        <span className="status status-error">{messages.stageUpdateFailed}</span>
      ) : null}
    </form>
  );
}

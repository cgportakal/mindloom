import Link from 'next/link';
import type { Locale, Messages } from '@mindloom/shared';
import { getIdeaExcerpt, getIdeaTitle, isIdeaStage, stageLabel } from '../lib/ideas';

export interface IdeaListItem {
  id: string;
  title: string;
  current_content_md: string;
  stage: string;
  created_at: string;
}

export function IdeaList({
  ideas,
  messages,
  locale,
  activeId,
  emptyMessage,
}: {
  ideas: IdeaListItem[];
  messages: Messages;
  locale: Locale;
  activeId?: string;
  emptyMessage: string;
}) {
  if (ideas.length === 0) {
    return <p className="status">{emptyMessage}</p>;
  }

  return (
    <div className="idea-list">
      {ideas.map((idea) => {
        const title = getIdeaTitle(idea.title, idea.current_content_md) || messages.untitledIdea;
        const stageClass = isIdeaStage(idea.stage) ? idea.stage : 'seed';
        const label = stageLabel(idea.stage, messages) ?? idea.stage;

        return (
          <Link
            key={idea.id}
            href={`/ideas/${idea.id}`}
            className={`idea-item idea-link${activeId === idea.id ? ' active' : ''}`}
          >
            <div className="idea-title">{title}</div>
            <div className="idea-excerpt">{getIdeaExcerpt(idea.current_content_md)}</div>
            <div className="idea-meta">
              <span className={`stage-badge stage-${stageClass}`}>{label}</span>
              <time dateTime={idea.created_at}>
                {new Date(idea.created_at).toLocaleDateString(
                  locale === 'tr' ? 'tr-TR' : 'en-US',
                )}
              </time>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

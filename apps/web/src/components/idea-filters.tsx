import Link from 'next/link';
import type { Messages } from '@mindloom/shared';
import {
  buildIdeaHref,
  IDEA_STAGES,
  stageLabel,
  type IdeaStage,
} from '../lib/ideas';

export function IdeaFilters({
  messages,
  query,
  stage,
}: {
  messages: Messages;
  query: string | null;
  stage: IdeaStage | null;
}) {
  const hasFilters = Boolean(query || stage);

  return (
    <div className="idea-filters">
      <form className="search-row" action="/" method="get" role="search">
        {stage ? <input type="hidden" name="stage" value={stage} /> : null}
        <input
          className="input"
          type="search"
          name="q"
          defaultValue={query ?? ''}
          placeholder={messages.searchPlaceholder}
          aria-label={messages.searchPlaceholder}
        />
        <button className="button" type="submit">
          {messages.searchAction}
        </button>
      </form>

      <div className="stage-filters">
        <Link
          className={`filter-chip${stage ? '' : ' active'}`}
          href={buildIdeaHref(null, query ?? undefined)}
        >
          {messages.allStages}
        </Link>
        {IDEA_STAGES.map((value) => (
          <Link
            key={value}
            className={`filter-chip${stage === value ? ' active' : ''}`}
            href={buildIdeaHref(value, query ?? undefined)}
          >
            {stageLabel(value, messages) ?? value}
          </Link>
        ))}
      </div>

      {hasFilters ? (
        <Link className="status" href="/">
          {messages.clearFilters}
        </Link>
      ) : null}
    </div>
  );
}

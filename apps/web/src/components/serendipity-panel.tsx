import Link from 'next/link';
import type { Messages } from '@mindloom/shared';
import { decideSerendipityAction } from '../app/serendipity-actions';
import type { WeeklySeedItem } from '../lib/serendipity-data';

export function SerendipityPanel({
  items,
  messages,
}: {
  items: WeeklySeedItem[];
  messages: Messages;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="panel serendipity-panel">
      <div className="panel-heading">
        <h2 className="panel-title">{messages.serendipityTitle}</h2>
        <span className="status">{messages.serendipityHint}</span>
      </div>
      <p className="status">{messages.serendipityBody}</p>
      <ul className="serendipity-list">
        {items.map((item) => (
          <li className="serendipity-item" key={item.offerId}>
            <Link className="serendipity-title" href={`/ideas/${item.nodeId}`}>
              {item.title || messages.untitledIdea}
            </Link>
            <form action={decideSerendipityAction} className="serendipity-actions">
              <input type="hidden" name="offerId" value={item.offerId} />
              <button className="serendipity-button primary" name="decision" value="promote">
                {messages.serendipityPromote}
              </button>
              <button className="serendipity-button" name="decision" value="snooze">
                {messages.serendipitySnooze}
              </button>
              <button className="serendipity-button" name="decision" value="archive">
                {messages.serendipityArchive}
              </button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}

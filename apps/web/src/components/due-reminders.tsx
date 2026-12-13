'use client';

import Link from 'next/link';
import { useTransition } from 'react';
import type { Messages } from '@mindloom/shared';
import { dismissReminder, snoozeReminder } from '../app/ideas/[id]/reminder-actions';

export interface DueReminderItem {
  id: string;
  nodeId: string;
  title: string;
  remindAt: string;
}

export function DueReminders({
  reminders,
  messages,
  dateLocale,
}: {
  reminders: DueReminderItem[];
  messages: Messages;
  dateLocale: string;
}) {
  const [busy, startTransition] = useTransition();

  if (reminders.length === 0) {
    return null;
  }

  const run = (action: () => Promise<boolean>) => {
    startTransition(async () => {
      await action();
    });
  };

  return (
    <section className="due-reminders" aria-label={messages.reminderDueTitle}>
      <div className="panel-heading">
        <h2 className="panel-title">{messages.reminderDueTitle}</h2>
        <span className="status">{reminders.length}</span>
      </div>
      <ul className="due-reminder-list">
        {reminders.map((reminder) => (
          <li className="due-reminder-item" key={reminder.id}>
            <div className="due-reminder-text">
              <Link href={`/ideas/${reminder.nodeId}`}>{reminder.title}</Link>
              <time dateTime={reminder.remindAt}>
                {new Date(reminder.remindAt).toLocaleString(dateLocale)}
              </time>
            </div>
            <div className="due-reminder-actions">
              <button
                type="button"
                className="button-secondary"
                disabled={busy}
                onClick={() => run(() => snoozeReminder(reminder.id, 60))}
              >
                {messages.reminderSnoozeHour}
              </button>
              <button
                type="button"
                className="button-secondary"
                disabled={busy}
                onClick={() => run(() => dismissReminder(reminder.id))}
              >
                {messages.reminderDismiss}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

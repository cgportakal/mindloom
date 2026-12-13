'use client';

import { useActionState, useEffect, useId, useRef, useTransition } from 'react';
import type { Messages } from '@mindloom/shared';
import {
  completeReminder,
  createReminderForIdea,
  dismissReminder,
  snoozeReminder,
} from '../app/ideas/[id]/reminder-actions';
import type { ReminderActionState } from '../lib/reminder-action';

export interface ReminderItem {
  id: string;
  remindAt: string;
  status: string;
  naturalText: string | null;
  snoozeCount: number;
}

const initialState: ReminderActionState = { status: 'idle' };

function statusLabel(status: string, messages: Messages): string {
  switch (status) {
    case 'pending':
      return messages.reminderStatusPending;
    case 'sent':
      return messages.reminderStatusSent;
    case 'dismissed':
      return messages.reminderStatusDismissed;
    case 'completed':
      return messages.reminderStatusCompleted;
    case 'snoozed':
      return messages.reminderStatusSnoozed;
    default:
      return status;
  }
}

export function ReminderPanel({
  ideaId,
  reminders,
  messages,
  dateLocale,
}: {
  ideaId: string;
  reminders: ReminderItem[];
  messages: Messages;
  dateLocale: string;
}) {
  const [state, formAction, pending] = useActionState(createReminderForIdea, initialState);
  const [busy, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement | null>(null);
  const textId = useId();
  const datetimeId = useId();

  useEffect(() => {
    if (state.status === 'success') {
      formRef.current?.reset();
    }
  }, [state]);

  const errorMessage =
    state.status === 'error'
      ? state.code === 'EMPTY'
        ? messages.reminderEmptyText
        : state.code === 'UNRECOGNIZED'
          ? messages.reminderUnrecognized
          : state.code === 'PAST'
            ? messages.reminderPast
            : state.code === 'UNAUTHENTICATED'
              ? messages.readerErrorUnauthenticated
              : messages.reminderError
      : null;

  const run = (action: () => Promise<boolean>) => {
    startTransition(async () => {
      await action();
    });
  };

  return (
    <section className="reminder-panel">
      <div className="panel-heading">
        <h2 className="panel-title">{messages.reminderTitle}</h2>
        <span className="status">{reminders.length}</span>
      </div>

      <form ref={formRef} className="reminder-form" action={formAction}>
        <input type="hidden" name="ideaId" value={ideaId} />
        <label className="status" htmlFor={textId}>
          {messages.reminderTextLabel}
        </label>
        <input
          id={textId}
          className="input"
          name="text"
          placeholder={messages.reminderTextPlaceholder}
          autoComplete="off"
        />

        <label className="status" htmlFor={datetimeId}>
          {messages.reminderDateTimeLabel}
        </label>
        <input
          id={datetimeId}
          className="input"
          name="datetimeLocal"
          type="datetime-local"
        />

        <div className="reminder-form-actions">
          {errorMessage ? (
            <span className="status status-error">{errorMessage}</span>
          ) : (
            <span className="status">{messages.reminderFormHint}</span>
          )}
          <button className="button" type="submit" disabled={pending}>
            {pending ? messages.reminderSubmitting : messages.reminderSubmit}
          </button>
        </div>
      </form>

      {reminders.length === 0 ? (
        <p className="status">{messages.reminderEmpty}</p>
      ) : (
        <ul className="reminder-list">
          {reminders.map((reminder) => (
            <li className="reminder-item" key={reminder.id}>
              <div className="reminder-meta">
                <time dateTime={reminder.remindAt}>
                  {new Date(reminder.remindAt).toLocaleString(dateLocale)}
                </time>
                <span className={`reminder-badge reminder-${reminder.status}`}>
                  {statusLabel(reminder.status, messages)}
                </span>
              </div>
              {reminder.naturalText ? (
                <p className="reminder-natural">“{reminder.naturalText}”</p>
              ) : null}

              {reminder.status !== 'completed' && reminder.status !== 'dismissed' ? (
                <div className="reminder-actions">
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
                    onClick={() => run(() => snoozeReminder(reminder.id, 24 * 60))}
                  >
                    {messages.reminderSnoozeDay}
                  </button>
                  <button
                    type="button"
                    className="button-secondary"
                    disabled={busy}
                    onClick={() => run(() => completeReminder(reminder.id))}
                  >
                    {messages.reminderComplete}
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
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

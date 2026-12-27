'use client';

import { useEffect, useRef } from 'react';
import { markDueReminders } from '../app/reminder-sync-actions';

export function ReminderAutoSync() {
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) {
      return;
    }
    startedRef.current = true;
    void markDueReminders().catch(() => undefined);
  }, []);

  return null;
}

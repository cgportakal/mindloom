import { describe, expect, it, vi } from 'vitest';
import { notifyCaptureQueued, subscribeToCaptureQueue } from './capture-events';

describe('capture queue events', () => {
  it('notifies every subscriber', () => {
    const first = vi.fn();
    const second = vi.fn();

    const unsubscribeFirst = subscribeToCaptureQueue(first);
    const unsubscribeSecond = subscribeToCaptureQueue(second);

    notifyCaptureQueued();

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    unsubscribeFirst();
    unsubscribeSecond();
  });

  it('stops notifying after unsubscribe', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToCaptureQueue(listener);

    unsubscribe();
    notifyCaptureQueued();

    expect(listener).not.toHaveBeenCalled();
  });
});

type Listener = () => void;

const listeners = new Set<Listener>();

export function notifyCaptureQueued(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeToCaptureQueue(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

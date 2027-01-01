export type LiveStatusTone = 'success' | 'error' | 'warning' | 'info';

export interface LiveStatusProps {
  message: string | null;
  tone?: LiveStatusTone;
  retryLabel?: string;
  onRetry?: () => void;
}

export function LiveStatus({
  message,
  tone = 'info',
  retryLabel,
  onRetry,
}: LiveStatusProps) {
  if (!message) {
    return null;
  }

  const isError = tone === 'error';
  return (
    <div
      className={`status status-${tone} live-status`}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
    >
      <span>{message}</span>
      {onRetry && retryLabel ? (
        <button type="button" className="button button-secondary live-status-retry" onClick={onRetry}>
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

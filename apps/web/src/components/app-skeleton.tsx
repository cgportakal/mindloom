export type AppSkeletonVariant = 'default' | 'list' | 'detail' | 'form';

export function AppSkeleton({
  label,
  variant = 'default',
}: {
  label: string;
  variant?: AppSkeletonVariant;
}) {
  return (
    <main className="app-shell wide" aria-busy="true" aria-live="polite" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className="topbar" aria-hidden="true">
        <div className="skeleton skeleton-pill" style={{ width: 148 }} />
        <div className="topbar-nav">
          <div className="skeleton skeleton-pill" style={{ width: 78 }} />
          <div className="skeleton skeleton-pill" style={{ width: 78 }} />
          <div className="skeleton skeleton-pill" style={{ width: 64 }} />
        </div>
      </div>
      {variant === 'form' ? (
        <div className="panel" aria-hidden="true">
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-line" style={{ width: '86%' }} />
          <div className="skeleton skeleton-panel" style={{ height: 42, marginBottom: 12 }} />
          <div className="skeleton skeleton-panel" style={{ height: 42, marginBottom: 12 }} />
          <div className="skeleton skeleton-pill" style={{ width: 140 }} />
        </div>
      ) : variant === 'detail' ? (
        <section className="workshop detail" aria-hidden="true">
          {[0, 1, 2].map((column) => (
            <div className="panel" key={column}>
              <div className="skeleton skeleton-title" />
              <div className="skeleton skeleton-line" style={{ width: '88%' }} />
              <div className="skeleton skeleton-line" style={{ width: '72%' }} />
              <div className="skeleton skeleton-panel" style={{ height: 120, marginTop: 14 }} />
            </div>
          ))}
        </section>
      ) : variant === 'list' ? (
        <section className="workshop workshop-single" aria-hidden="true">
          <div className="panel">
            <div className="skeleton skeleton-title" />
            {[0, 1, 2, 3].map((row) => (
              <div className="skeleton skeleton-panel" style={{ height: 58, marginBottom: 10 }} key={row} />
            ))}
          </div>
        </section>
      ) : (
        <>
          <div
            className="skeleton skeleton-panel"
            style={{ height: 128, marginBottom: 24 }}
            aria-hidden="true"
          />
          <section className="workshop workshop-single" aria-hidden="true">
            <div className="panel">
              <div
                className="skeleton skeleton-line"
                style={{ width: '38%', height: 20, marginBottom: 18 }}
              />
              <div className="skeleton skeleton-panel" style={{ height: 160, marginBottom: 12 }} />
              <div className="skeleton skeleton-line" style={{ width: '72%' }} />
            </div>
          </section>
        </>
      )}
    </main>
  );
}

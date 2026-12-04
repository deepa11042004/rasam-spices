export default function SettingsLoading() {
  return (
    <div role="status" className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <p className="text-sm font-medium text-admin-ink-muted">Loading your settings…</p>
      {[0, 1, 2].map((i) => (
        <div key={i} aria-hidden="true" className="h-40 animate-pulse rounded-lg border border-admin-border bg-admin-surface motion-reduce:animate-none" />
      ))}
    </div>
  );
}

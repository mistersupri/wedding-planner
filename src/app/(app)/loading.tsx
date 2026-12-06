export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="animate-pulse">
      <div className="h-4 w-32 rounded bg-sunken" />
      <div className="mt-3 h-9 w-64 rounded bg-sunken" />
      <div className="rule-double mt-5 opacity-60" aria-hidden />
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="h-40 rounded-[var(--radius-card)] border border-line bg-surface" />
        <div className="h-40 rounded-[var(--radius-card)] border border-line bg-surface" />
      </div>
      <span className="sr-only">Memuat data…</span>
    </div>
  );
}

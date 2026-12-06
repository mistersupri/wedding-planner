export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center px-4 py-10 sm:justify-center">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="font-display text-[44px] leading-none font-semibold text-accent">Wedora</p>
          <p className="mt-2 font-display text-lg italic text-muted">Persiapan pernikahan, tertata berdua.</p>
        </div>
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">{children}</div>
      </div>
    </main>
  );
}

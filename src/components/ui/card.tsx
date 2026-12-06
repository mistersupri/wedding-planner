export function Card({ className = "", children, as: As = "section", ...rest }: { className?: string; children: React.ReactNode; as?: "section" | "div" | "article" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <As className={`rounded-[var(--radius-card)] border border-line bg-surface ${className}`} {...rest}>
      {children}
    </As>
  );
}

export function CardHeader({ title, action, sub }: { title: React.ReactNode; action?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {sub ? <p className="text-[13px] text-muted">{sub}</p> : null}
      </div>
      {action}
    </div>
  );
}

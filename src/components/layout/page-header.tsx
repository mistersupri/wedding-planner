export function PageHeader({ eyebrow, title, children, actions }: { eyebrow?: string; title: string; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow ? <p className="text-[13px] text-muted">{eyebrow}</p> : null}
          <h1 className="font-display text-[34px] leading-[1.1] font-semibold text-ink sm:text-[40px]">{title}</h1>
          {children ? <div className="mt-2 max-w-2xl text-sm text-muted">{children}</div> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      <div className="rule-double mt-5" aria-hidden />
    </div>
  );
}

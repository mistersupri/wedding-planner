/**
 * Budget meter: one horizontal bar split into paid / committed / free.
 * A single bar because the three parts sum to the total; a pie would hide
 * the order (paid first, then what is already promised).
 */
export function BudgetMeter({ total, paid, outstanding }: { total: number; paid: number; outstanding: number }) {
  const pct = (n: number) => Math.max(0, Math.min(100, (n / total) * 100));
  const p = pct(paid);
  const o = Math.min(100 - p, pct(outstanding));
  const over = paid + outstanding > total;
  return (
    <div>
      <div
        className="flex h-3 w-full gap-[2px] overflow-hidden rounded-[4px] bg-sunken ring-1 ring-line ring-inset"
        role="img"
        aria-label={`Dibayar ${p.toFixed(0)} persen, sudah dijanjikan ${o.toFixed(0)} persen dari total anggaran`}
      >
        <div className="h-full bg-accent" style={{ width: `${p}%` }} />
        <div
          className="h-full bg-accent/35"
          style={{ width: `${o}%`, backgroundImage: "repeating-linear-gradient(135deg, transparent 0 3px, rgb(255 255 255 / 0.35) 3px 5px)" }}
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[1px] bg-accent" /> Dibayar
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[1px] bg-accent/35" /> Belum dibayar
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[1px] bg-sunken ring-1 ring-line" /> Sisa bebas
        </span>
        {over ? <span className="font-medium text-danger">Kewajiban melebihi anggaran</span> : null}
      </div>
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-sunken" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-full bg-accent" style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

import { daysUntil } from "@/lib/finance";
import { formatDate } from "@/lib/format";

/** Due date with its urgency spelled out, so colour is never the only signal. */
export function DueLabel({ date, done = false, now = new Date() }: { date: Date | null; done?: boolean; now?: Date }) {
  if (!date) return <span className="text-muted">Tanpa tenggat</span>;
  const d = daysUntil(date, now);
  const text = formatDate(date);
  if (done) return <span className="num text-muted">{text}</span>;
  if (d < 0)
    return (
      <span className="num font-medium text-danger">
        {text} · lewat {-d} hari
      </span>
    );
  if (d <= 7)
    return (
      <span className="num font-medium text-warn">
        {text} · {d === 0 ? "hari ini" : `${d} hari lagi`}
      </span>
    );
  return <span className="num text-muted">{text}</span>;
}

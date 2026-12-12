import { Tag } from "@/components/ui/tag";
import { DueLabel } from "@/features/shared-due";
import { TransactionDialog, type TxValues } from "./dialogs";
import { markPaidAction } from "@/server/actions/budget";
import { formatDate, formatRupiah } from "@/lib/format";
import { txStatusLabel } from "@/lib/labels";

type Row = {
  id: string;
  title: string;
  description: string | null;
  type: "EXPENSE" | "INCOME";
  status: "PLANNED" | "PAID" | "CANCELLED";
  amount: unknown;
  categoryId: string | null;
  vendorId: string | null;
  dueDate: Date | null;
  paidAt: Date | null;
  paymentMethod: string | null;
  referenceNumber: string | null;
  budgetAmount?: unknown;
  billedAmount?: unknown;
  dpAmount?: unknown;
  category?: { name: string } | null;
  vendor?: { name: string } | null;
};

type Opt = { id: string; name: string };

export function toTxValues(t: Row): TxValues {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    type: t.type,
    status: t.status,
    amount: Number(t.amount),
    categoryId: t.categoryId,
    vendorId: t.vendorId,
    dueDate: t.dueDate?.toISOString() ?? null,
    paidAt: t.paidAt?.toISOString() ?? null,
    paymentMethod: t.paymentMethod,
    referenceNumber: t.referenceNumber,
    budgetAmount: t.budgetAmount == null ? null : Number(t.budgetAmount),
    billedAmount: t.billedAmount == null ? null : Number(t.billedAmount),
    dpAmount: t.dpAmount == null ? null : Number(t.dpAmount),
  };
}

const tone = { PLANNED: "warn", PAID: "ok", CANCELLED: "neutral" } as const;

/** Rows stack into cards on phones; the same markup reads as a ledger on desktop. */
export function TransactionList({ rows, categories, vendors, showVendor = true }: { rows: Row[]; categories: Opt[]; vendors: Opt[]; showVendor?: boolean }) {
  const now = new Date();
  return (
    <ul className="divide-y divide-line">
      {rows.map((t) => {
        const amount = Number(t.amount);
        return (
          <li key={t.id} className="grid gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[1fr_auto] sm:px-5">
            <div className="min-w-0 text-sm">
              <TransactionDialog trigger="title" tx={toTxValues(t)} categories={categories} vendors={vendors} />
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                <Tag tone={tone[t.status]}>{t.type === "INCOME" ? "Pemasukan" : txStatusLabel[t.status]}</Tag>
                {t.category ? <span>{t.category.name}</span> : <span>Tanpa kategori</span>}
                {showVendor && t.vendor ? <span>· {t.vendor.name}</span> : null}
                {t.status === "PAID" && t.paidAt ? <span className="num">· dibayar {formatDate(t.paidAt)}</span> : null}
                {t.status === "PLANNED" && t.dueDate ? (
                  <span>
                    · <DueLabel date={t.dueDate} now={now} />
                  </span>
                ) : null}
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className={`num text-[15px] font-semibold ${t.status === "CANCELLED" ? "text-muted line-through" : ""}`}>
                {t.type === "INCOME" ? "+" : ""}
                {formatRupiah(amount)}
              </span>
              <TransactionDialog trigger="icon" tx={toTxValues(t)} categories={categories} vendors={vendors} />
              {t.status === "PLANNED" && t.type === "EXPENSE" ? (
                <form action={markPaidAction}>
                  <input type="hidden" name="id" value={t.id} />
                  <button type="submit" className="min-h-11 rounded-[var(--radius-control)] border border-line-strong px-3 text-[13px] font-medium hover:bg-sunken">
                    Tandai lunas
                  </button>
                </form>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

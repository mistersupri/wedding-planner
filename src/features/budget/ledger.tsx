import { Tag } from "@/components/ui/tag";
import { DueLabel } from "@/features/shared-due";
import { BulkBar, BulkProvider, RowCheck, SelectAll } from "@/features/bulk/bulk";
import { CategoryDialog, TransactionDialog } from "./dialogs";
import { toTxValues } from "./transaction-list";
import { markPaidAction } from "@/server/actions/budget";
import { ledgerTotals } from "@/lib/finance";
import { formatDate, formatRupiah } from "@/lib/format";
import { txStatusLabel } from "@/lib/labels";

type Opt = { id: string; name: string };

type LedgerRow = Parameters<typeof toTxValues>[0] & { category?: { name: string } | null; vendor?: { name: string } | null };

export type LedgerGroup = {
  key: string;
  category: { id: string; name: string; description: string | null; plannedAmount: number } | null;
  /** Every row of the group (totals use these). */
  all: LedgerRow[];
  /** Rows that pass the status filter. */
  rows: LedgerRow[];
};

const tone = { PLANNED: "warn", PAID: "ok", CANCELLED: "neutral" } as const;
const money = (n: number | null | undefined) => (n == null || n === 0 ? "–" : formatRupiah(n));
const num = (v: unknown) => (v == null ? null : Number(v));

const th = "px-3 py-3 font-medium";
const thRight = `${th} text-right`;

function Amounts({ t }: { t: LedgerRow }) {
  const amount = Number(t.amount);
  return (
    <>
      <td className="num whitespace-nowrap px-3 py-3 text-right text-muted">{money(num(t.budgetAmount))}</td>
      <td className="num whitespace-nowrap px-3 py-3 text-right text-muted">{money(num(t.billedAmount))}</td>
      <td className="num whitespace-nowrap px-3 py-3 text-right text-muted">{money(num(t.dpAmount))}</td>
      <td className={`num whitespace-nowrap px-3 py-3 text-right font-semibold ${t.status === "CANCELLED" ? "text-muted line-through" : ""}`}>
        {t.type === "INCOME" ? "+" : ""}
        {formatRupiah(amount)}
      </td>
    </>
  );
}

function PayButton({ t }: { t: LedgerRow }) {
  if (t.status !== "PLANNED" || t.type !== "EXPENSE") return null;
  return (
    <form action={markPaidAction}>
      <input type="hidden" name="id" value={t.id} />
      <button type="submit" className="min-h-11 rounded-[var(--radius-control)] border border-line-strong px-3 text-[13px] font-medium whitespace-nowrap hover:bg-sunken sm:min-h-9">
        Tandai lunas
      </button>
    </form>
  );
}

function Meta({ t, now }: { t: LedgerRow; now: Date }) {
  return (
    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
      {t.vendor ? <span>{t.vendor.name}</span> : null}
      {t.status === "PAID" && t.paidAt ? <span className="num">dibayar {formatDate(t.paidAt)}</span> : null}
      {t.status === "PLANNED" && t.dueDate ? <DueLabel date={t.dueDate} now={now} /> : null}
    </p>
  );
}

export function Ledger({ groups, categories, vendors, filtering }: { groups: LedgerGroup[]; categories: Opt[]; vendors: Opt[]; filtering: boolean }) {
  const now = new Date();
  const visible = groups.filter((g) => !filtering || g.rows.length > 0);
  const everything = ledgerTotals(groups.flatMap((g) => g.all.map(toLedger)));
  const planned = groups.reduce((a, g) => a + (g.category?.plannedAmount ?? 0), 0);

  return (
    <BulkProvider entity="transaction" noun="transaksi">
      <BulkBar />
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
        {/* Desktop and tablet: one ledger table, a body per category. */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[860px] text-sm">
            <caption className="sr-only">Anggaran per kategori beserta transaksinya</caption>
            <thead>
              <tr className="border-b border-line text-left text-[13px] text-muted">
                <th scope="col" className="w-12 px-5 py-3"><span className="sr-only">Pilih</span></th>
                <th scope="col" className={th}>Item</th>
                <th scope="col" className={th}>Status</th>
                <th scope="col" className={thRight}>Anggaran</th>
                <th scope="col" className={thRight}>Tagihan</th>
                <th scope="col" className={thRight}>DP</th>
                <th scope="col" className={thRight}>Nominal</th>
                <th scope="col" className="px-3 py-3"><span className="sr-only">Aksi</span></th>
              </tr>
            </thead>
            {visible.map((g) => {
              const t = ledgerTotals(g.all.map(toLedger));
              const ids = g.rows.map((r) => r.id);
              const over = g.category && g.category.plannedAmount > 0 && t.paid + t.outstanding > g.category.plannedAmount;
              return (
                <tbody key={g.key} className="border-t border-line-strong">
                  <tr className="bg-sunken">
                    <td className="px-5 py-2">{ids.length ? <SelectAll ids={ids} label={`semua transaksi ${g.category?.name ?? "tanpa kategori"}`} /> : null}</td>
                    <th scope="rowgroup" colSpan={2} className="px-3 py-2 text-left align-middle">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {g.category ? (
                          <CategoryDialog category={{ ...g.category, txCount: g.all.length }} />
                        ) : (
                          <span className="font-medium">Tanpa kategori</span>
                        )}
                        <TransactionDialog trigger="add" label="Tambah" categories={categories} vendors={vendors} defaults={{ categoryId: g.category?.id ?? null }} />
                      </div>
                      <p className="num mt-1 text-[12px] font-normal text-muted">
                        Dibayar {formatRupiah(t.paid)}
                        {t.outstanding > 0 ? ` · Belum dibayar ${formatRupiah(t.outstanding)}` : ""}
                        {over ? <span className="ml-2 font-medium text-danger">Melebihi anggaran kategori</span> : null}
                      </p>
                    </th>
                    <td className="num whitespace-nowrap px-3 py-2 text-right font-semibold">{g.category ? money(g.category.plannedAmount) : "–"}</td>
                    <td className="num whitespace-nowrap px-3 py-2 text-right font-semibold">{money(t.billed)}</td>
                    <td className="num whitespace-nowrap px-3 py-2 text-right font-semibold">{money(t.dp)}</td>
                    <td className="num whitespace-nowrap px-3 py-2 text-right font-semibold">{money(t.amount)}</td>
                    <td />
                  </tr>
                  {g.rows.length === 0 ? (
                    <tr>
                      <td />
                      <td colSpan={7} className="px-3 py-3 text-[13px] text-muted">Belum ada transaksi. Pakai tombol Tambah untuk mencatat DP atau tagihan pertama.</td>
                    </tr>
                  ) : (
                    g.rows.map((r) => (
                      <tr key={r.id} className="border-t border-line align-top">
                        <td className="px-5 py-2"><RowCheck id={r.id} label={r.title} /></td>
                        <td className="max-w-xs px-3 py-3">
                          <TransactionDialog trigger="title" tx={toTxValues(r)} categories={categories} vendors={vendors} />
                          <Meta t={r} now={now} />
                        </td>
                        <td className="px-3 py-3"><Tag tone={tone[r.status]}>{r.type === "INCOME" ? "Pemasukan" : txStatusLabel[r.status]}</Tag></td>
                        <Amounts t={r} />
                        <td className="px-3 py-1.5">
                          <div className="flex items-center justify-end gap-1">
                            <PayButton t={r} />
                            <TransactionDialog trigger="icon" tx={toTxValues(r)} categories={categories} vendors={vendors} />
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              );
            })}
            <tfoot>
              <tr className="border-t-2 border-line-strong bg-sunken font-semibold">
                <td />
                <th scope="row" colSpan={2} className="px-3 py-3 text-left">Total</th>
                <td className="num whitespace-nowrap px-3 py-3 text-right">{money(planned)}</td>
                <td className="num whitespace-nowrap px-3 py-3 text-right">{money(everything.billed)}</td>
                <td className="num whitespace-nowrap px-3 py-3 text-right">{money(everything.dp)}</td>
                <td className="num whitespace-nowrap px-3 py-3 text-right">{money(everything.amount)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Phones: the same groups as stacked cards. */}
        <div className="md:hidden">
          {visible.map((g) => {
            const t = ledgerTotals(g.all.map(toLedger));
            return (
              <section key={g.key} aria-label={g.category?.name ?? "Tanpa kategori"} className="border-t border-line-strong first:border-t-0">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-sunken px-4 py-2">
                  <div>
                    {g.category ? <CategoryDialog category={{ ...g.category, txCount: g.all.length }} /> : <span className="font-medium">Tanpa kategori</span>}
                    <p className="num text-[12px] text-muted">
                      {g.category ? `Anggaran ${money(g.category.plannedAmount)} · ` : ""}Dibayar {formatRupiah(t.paid)}
                    </p>
                  </div>
                  <TransactionDialog trigger="add" label="Tambah" categories={categories} vendors={vendors} defaults={{ categoryId: g.category?.id ?? null }} />
                </div>
                {g.rows.length === 0 ? (
                  <p className="px-4 py-3 text-[13px] text-muted">Belum ada transaksi.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {g.rows.map((r) => (
                      <li key={r.id} className="flex items-start gap-3 px-4 py-3">
                        <RowCheck id={r.id} label={r.title} />
                        <div className="min-w-0 flex-1 text-sm">
                          <div className="flex items-start justify-between gap-2">
                            <TransactionDialog trigger="title" tx={toTxValues(r)} categories={categories} vendors={vendors} />
                            <Tag tone={tone[r.status]}>{r.type === "INCOME" ? "Pemasukan" : txStatusLabel[r.status]}</Tag>
                          </div>
                          <Meta t={r} now={now} />
                          <dl className="num mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px]">
                            <div><dt className="text-muted">Anggaran</dt><dd>{money(num(r.budgetAmount))}</dd></div>
                            <div><dt className="text-muted">Tagihan</dt><dd>{money(num(r.billedAmount))}</dd></div>
                            <div><dt className="text-muted">DP</dt><dd>{money(num(r.dpAmount))}</dd></div>
                            <div><dt className="text-muted">Nominal</dt><dd className="font-semibold">{formatRupiah(Number(r.amount))}</dd></div>
                          </dl>
                          <div className="mt-2 flex items-center gap-2">
                            <PayButton t={r} />
                          </div>
                        </div>
                        <TransactionDialog trigger="icon" tx={toTxValues(r)} categories={categories} vendors={vendors} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
          <dl className="num grid grid-cols-2 gap-x-3 gap-y-1 border-t-2 border-line-strong bg-sunken px-4 py-3 text-[13px]">
            <div><dt className="text-muted">Total anggaran</dt><dd className="font-semibold">{money(planned)}</dd></div>
            <div><dt className="text-muted">Total tagihan</dt><dd className="font-semibold">{money(everything.billed)}</dd></div>
            <div><dt className="text-muted">Total DP</dt><dd className="font-semibold">{money(everything.dp)}</dd></div>
            <div><dt className="text-muted">Total nominal</dt><dd className="font-semibold">{money(everything.amount)}</dd></div>
          </dl>
        </div>
      </div>
    </BulkProvider>
  );
}

function toLedger(t: LedgerRow) {
  return { type: t.type, status: t.status, amount: Number(t.amount), budgetAmount: num(t.budgetAmount), billedAmount: num(t.billedAmount), dpAmount: num(t.dpAmount) };
}

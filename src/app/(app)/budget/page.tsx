import Link from "next/link";
import { Prisma } from "@prisma/client";
import { requireWeddingAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { toTx } from "@/server/queries";
import { summarizeBudget, categoryBreakdown } from "@/lib/finance";
import { formatRupiah } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { BudgetMeter } from "@/features/dashboard/meter";
import { CategoryDialog, TotalBudgetDialog, TransactionDialog } from "@/features/budget/dialogs";
import { TransactionList } from "@/features/budget/transaction-list";

export const metadata = { title: "Anggaran" };

const filters = [
  { key: "planned", label: "Belum dibayar" },
  { key: "paid", label: "Dibayar" },
  { key: "all", label: "Semua" },
] as const;

export default async function BudgetPage({ searchParams }: { searchParams: Promise<{ tx?: string; cat?: string }> }) {
  const { wedding, weddingId } = await requireWeddingAccess();
  const sp = await searchParams;
  const tab = filters.some((f) => f.key === sp.tx) ? sp.tx! : "planned";

  const [categories, allTx, vendors] = await Promise.all([
    prisma.budgetCategory.findMany({ where: { weddingId }, include: { _count: { select: { transactions: true } } }, orderBy: { name: "asc" } }),
    prisma.financialTransaction.findMany({
      where: { weddingId },
      include: { category: { select: { name: true } }, vendor: { select: { name: true } } },
      orderBy: [{ status: "asc" }, { dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
    }),
    prisma.vendor.findMany({ where: { weddingId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  const total = wedding.totalBudget == null ? null : Number(wedding.totalBudget);
  const txs = allTx.map(toTx);
  const s = summarizeBudget(total, categories.map((c) => Number(c.plannedAmount)), txs);
  const breakdown = categoryBreakdown(categories.map((c) => ({ id: c.id, name: c.name, plannedAmount: Number(c.plannedAmount) })), txs);
  const uncategorized = allTx.filter((t) => !t.categoryId && t.type === "EXPENSE" && t.status !== "CANCELLED").length;
  const catOpts = categories.map((c) => ({ id: c.id, name: c.name }));

  const statusFilter: Prisma.EnumTransactionStatusFilter | undefined = tab === "planned" ? { equals: "PLANNED" } : tab === "paid" ? { equals: "PAID" } : undefined;
  const shown = allTx.filter((t) => (!statusFilter ? true : t.status === statusFilter.equals) && (!sp.cat || t.categoryId === sp.cat));
  const activeCat = categories.find((c) => c.id === sp.cat);

  const figures = [
    { label: "Total anggaran", value: s.totalBudget, note: "Batas dana keseluruhan" },
    { label: "Sudah dibayar", value: s.paidExpenses, note: s.usedRatio != null ? `${(s.usedRatio * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}% dari total` : "Pengeluaran berstatus dibayar" },
    { label: "Belum dibayar", value: s.outstandingPayment, note: "Kewajiban yang tersisa" },
    { label: "Sisa setelah kewajiban", value: s.availableAfterCommitments, note: "Total − dibayar − belum dibayar" },
  ];

  return (
    <>
      <PageHeader
        title="Anggaran"
        actions={
          <>
            <TotalBudgetDialog value={total} />
            <TransactionDialog categories={catOpts} vendors={vendors} />
          </>
        }
      >
        Rencana per kategori: <span className="num font-medium text-ink">{formatRupiah(s.plannedBudget)}</span>
        {total != null && s.plannedBudget > total ? <span className="text-danger"> (melebihi total anggaran)</span> : null}
      </PageHeader>

      <section aria-label="Ringkasan keuangan" className="mb-8">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line lg:grid-cols-4">
          {figures.map((f, i) => (
            <div key={f.label} className="bg-surface p-4 sm:p-5">
              <dt className="text-[13px] text-muted">{f.label}</dt>
              <dd className={`num mt-1 font-display text-[22px] leading-tight font-semibold sm:text-[26px] ${i === 3 && (f.value ?? 0) < 0 ? "text-danger" : ""}`}>{formatRupiah(f.value)}</dd>
              <p className="mt-1 text-[12px] text-muted">{f.note}</p>
            </div>
          ))}
        </dl>
        {total != null ? (
          <div className="mt-4">
            <BudgetMeter total={total} paid={s.paidExpenses} outstanding={s.outstandingPayment} />
          </div>
        ) : null}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Card>
          <CardHeader title="Per kategori" sub="Batang menunjukkan porsi rencana yang sudah dibayar." action={<CategoryDialog />} />
          {categories.length === 0 ? (
            <EmptyState title="Belum ada kategori" action={<CategoryDialog />} />
          ) : (
            <ul className="divide-y divide-line">
              {breakdown.map((b) => {
                const c = categories.find((x) => x.id === b.id)!;
                const ratio = b.planned > 0 ? Math.min(1, b.paid / b.planned) : 0;
                const over = b.paid + b.outstanding > b.planned && b.planned > 0;
                return (
                  <li key={b.id} className="px-4 py-3 sm:px-5">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <CategoryDialog category={{ id: c.id, name: c.name, description: c.description, plannedAmount: b.planned, txCount: c._count.transactions }} />
                      <Link href={`/budget?tx=all&cat=${b.id}#transaksi`} className="num shrink-0 text-[13px] text-muted underline-offset-4 hover:text-ink hover:underline">
                        {c._count.transactions} transaksi
                      </Link>
                    </div>
                    <div
                      className="mt-2 h-2 w-full overflow-hidden rounded-[4px] bg-sunken ring-1 ring-line ring-inset"
                      title={`Dibayar ${formatRupiah(b.paid)} dari rencana ${formatRupiah(b.planned)}`}
                    >
                      <div className="h-full rounded-[4px] bg-accent" style={{ width: `${ratio * 100}%` }} />
                    </div>
                    <p className="num mt-1.5 flex flex-wrap justify-between gap-x-3 text-[12px] text-muted">
                      <span>
                        Dibayar {formatRupiah(b.paid)} / {formatRupiah(b.planned)}
                      </span>
                      {b.outstanding > 0 ? <span>Belum dibayar {formatRupiah(b.outstanding)}</span> : null}
                      {over ? <span className="w-full font-medium text-danger">Melebihi rencana kategori</span> : null}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
          {uncategorized > 0 ? <p className="border-t border-line px-4 py-3 text-[13px] text-muted sm:px-5">{uncategorized} transaksi belum diberi kategori.</p> : null}
        </Card>

        <Card id="transaksi">
          <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <h2 className="text-[15px] font-semibold">
              Transaksi{activeCat ? <span className="font-normal text-muted"> · {activeCat.name}</span> : null}
            </h2>
            <nav aria-label="Saring transaksi" className="flex gap-1">
              {filters.map((f) => (
                <Link
                  key={f.key}
                  href={`/budget?tx=${f.key}${sp.cat ? `&cat=${sp.cat}` : ""}#transaksi`}
                  aria-current={tab === f.key ? "page" : undefined}
                  className={`inline-flex min-h-10 items-center rounded-[var(--radius-control)] px-3 text-[13px] ${tab === f.key ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:bg-sunken"}`}
                >
                  {f.label}
                </Link>
              ))}
              {sp.cat ? (
                <Link href={`/budget?tx=${tab}#transaksi`} className="inline-flex min-h-10 items-center px-2 text-[13px] text-muted underline underline-offset-4">
                  Semua kategori
                </Link>
              ) : null}
            </nav>
          </div>
          {shown.length === 0 ? (
            <EmptyState title={tab === "planned" ? "Tidak ada tagihan tersisa" : "Belum ada transaksi"}>
              {tab === "planned" ? "Semua kewajiban di filter ini sudah dibayar." : "Catat DP, cicilan, atau pelunasan pertama."}
            </EmptyState>
          ) : (
            <TransactionList rows={shown} categories={catOpts} vendors={vendors} />
          )}
        </Card>
      </div>
    </>
  );
}

import Link from "next/link";
import { requireWeddingAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { toTx } from "@/server/queries";
import { summarizeBudget } from "@/lib/finance";
import { formatRupiah } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";
import { BudgetMeter } from "@/features/dashboard/meter";
import { CategoryDialog, TotalBudgetDialog, TransactionDialog } from "@/features/budget/dialogs";
import { Ledger, type LedgerGroup } from "@/features/budget/ledger";
import { IoMenu } from "@/features/io/io-menu";

export const metadata = { title: "Anggaran" };

const filters = [
  { key: "all", label: "Semua" },
  { key: "planned", label: "Belum dibayar" },
  { key: "paid", label: "Dibayar" },
] as const;

export default async function BudgetPage({ searchParams }: { searchParams: Promise<{ tx?: string }> }) {
  const { wedding, weddingId } = await requireWeddingAccess();
  const sp = await searchParams;
  const tab = filters.some((f) => f.key === sp.tx) ? sp.tx! : "all";

  const [categories, allTx, vendors] = await Promise.all([
    prisma.budgetCategory.findMany({ where: { weddingId }, orderBy: { name: "asc" } }),
    prisma.financialTransaction.findMany({
      where: { weddingId },
      include: { category: { select: { name: true } }, vendor: { select: { name: true } } },
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    }),
    prisma.vendor.findMany({ where: { weddingId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  const total = wedding.totalBudget == null ? null : Number(wedding.totalBudget);
  const s = summarizeBudget(total, categories.map((c) => Number(c.plannedAmount)), allTx.map(toTx));
  const catOpts = categories.map((c) => ({ id: c.id, name: c.name }));

  const passes = (status: string) => (tab === "planned" ? status === "PLANNED" : tab === "paid" ? status === "PAID" : true);
  const groups: LedgerGroup[] = categories.map((c) => {
    const all = allTx.filter((t) => t.categoryId === c.id);
    return { key: c.id, category: { id: c.id, name: c.name, description: c.description, plannedAmount: Number(c.plannedAmount) }, all, rows: all.filter((t) => passes(t.status)) };
  });
  const loose = allTx.filter((t) => !t.categoryId);
  if (loose.length > 0) groups.push({ key: "none", category: null, all: loose, rows: loose.filter((t) => passes(t.status)) });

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
            <IoMenu entity="transactions" noun="transaksi" />
            <TotalBudgetDialog value={total} />
            <CategoryDialog />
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

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-2xl font-semibold">Rincian per kategori</h2>
        <nav aria-label="Saring transaksi" className="flex gap-1">
          {filters.map((f) => (
            <Link
              key={f.key}
              href={f.key === "all" ? "/budget" : `/budget?tx=${f.key}`}
              aria-current={tab === f.key ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-[var(--radius-control)] px-3 text-[13px] ${tab === f.key ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:bg-sunken"}`}
            >
              {f.label}
            </Link>
          ))}
        </nav>
      </div>

      {groups.length === 0 ? (
        <Card>
          <EmptyState title="Belum ada kategori" action={<CategoryDialog />}>
            Buat kategori seperti Katering atau Dekorasi, lalu catat tagihan dan DP langsung di dalamnya.
          </EmptyState>
        </Card>
      ) : (
        <Ledger groups={groups} categories={catOpts} vendors={vendors} filtering={tab !== "all"} />
      )}
    </>
  );
}

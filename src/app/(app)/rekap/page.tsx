import { requireWeddingAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { toTx } from "@/server/queries";
import { categoryBreakdown, summarizeBudget, vendorBalance, sumWhere, daysUntil } from "@/lib/finance";
import { formatRupiah, formatDateLong } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { PostWeddingForm, PrintButton } from "@/features/settings/post-wedding-form";

export const metadata = { title: "Rekap Pasca Acara" };

export default async function RekapPage() {
  const { wedding, weddingId } = await requireWeddingAccess();
  const [categories, txs, vendors, taskDone, taskAll] = await Promise.all([
    prisma.budgetCategory.findMany({ where: { weddingId }, orderBy: { name: "asc" } }),
    prisma.financialTransaction.findMany({ where: { weddingId } }),
    prisma.vendor.findMany({ where: { weddingId, status: { in: ["DEAL", "COMPLETED"] } }, include: { transactions: true }, orderBy: { name: "asc" } }),
    prisma.task.count({ where: { weddingId, status: "COMPLETED" } }),
    prisma.task.count({ where: { weddingId, status: { not: "CANCELLED" } } }),
  ]);
  const t = txs.map(toTx);
  const total = wedding.totalBudget == null ? null : Number(wedding.totalBudget);
  const s = summarizeBudget(total, categories.map((c) => Number(c.plannedAmount)), t);
  const income = sumWhere(t, "INCOME", "PAID");
  const rows = categoryBreakdown(categories.map((c) => ({ id: c.id, name: c.name, plannedAmount: Number(c.plannedAmount) })), t).filter((r) => r.planned || r.paid || r.outstanding);
  const after = daysUntil(wedding.weddingDate, new Date(), wedding.timezone) < 0;

  return (
    <>
      <PageHeader
        title="Rekap Pasca Acara"
        actions={
          <>
            <a href="/api/export" className={buttonClass("secondary")}>
              Unduh transaksi (CSV)
            </a>
            <PrintButton />
          </>
        }
      >
        {after ? "Laporan akhir pengeluaran dan arsip persiapan." : `Halaman ini paling berguna setelah ${formatDateLong(wedding.weddingDate)}. Angka di bawah sudah terisi dari data saat ini.`}
      </PageHeader>

      <section aria-label="Ringkasan akhir" className="mb-8 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {[
          { l: "Total pengeluaran dibayar", v: formatRupiah(s.paidExpenses) },
          { l: "Masih terutang", v: formatRupiah(s.outstandingPayment) },
          { l: "Selisih terhadap anggaran", v: s.remainingBudget == null ? "Anggaran belum diisi" : formatRupiah(s.remainingBudget) },
          { l: "Tugas selesai", v: `${taskDone} dari ${taskAll}` },
        ].map((x) => (
          <div key={x.l} className="bg-surface p-4 sm:p-5">
            <p className="text-[13px] text-muted">{x.l}</p>
            <p className="num mt-1 font-display text-2xl font-semibold">{x.v}</p>
          </div>
        ))}
      </section>
      {income > 0 ? <p className="-mt-5 mb-8 text-sm text-muted">Pemasukan tercatat: <span className="num">{formatRupiah(income)}</span></p> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Rencana vs realisasi per kategori" />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[13px] text-muted">
                  <th scope="col" className="px-4 py-2.5 font-medium sm:px-5">Kategori</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Rencana</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Dibayar</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium sm:px-5">Selisih</th>
                </tr>
              </thead>
              <tbody className="num divide-y divide-line">
                {rows.map((r) => {
                  const diff = r.planned - r.paid - r.outstanding;
                  return (
                    <tr key={r.id}>
                      <th scope="row" className="px-4 py-2.5 text-left font-medium sm:px-5">{r.name}</th>
                      <td className="px-3 py-2.5 text-right">{formatRupiah(r.planned)}</td>
                      <td className="px-3 py-2.5 text-right">{formatRupiah(r.paid)}</td>
                      <td className={`px-4 py-2.5 text-right sm:px-5 ${diff < 0 ? "text-danger" : ""}`}>{diff < 0 ? "−" : ""}{formatRupiah(Math.abs(diff))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-4 py-2.5 text-[12px] text-muted sm:px-5">Selisih = rencana − dibayar − belum dibayar. Merah berarti melebihi rencana.</p>
        </Card>

        <Card>
          <CardHeader title="Vendor terpakai" />
          <ul className="divide-y divide-line">
            {vendors.map((v) => {
              const b = vendorBalance(v.agreedPrice == null ? null : Number(v.agreedPrice), v.transactions.map(toTx));
              return (
                <li key={v.id} className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm sm:px-5">
                  <span className="min-w-0">
                    <span className="font-medium">{v.name}</span> <span className="text-muted">· {v.category}</span>
                  </span>
                  <span className="num shrink-0">
                    {formatRupiah(b.paid)}
                    {b.balance != null && b.balance > 0 ? <span className="text-muted"> (sisa {formatRupiah(b.balance)})</span> : null}
                  </span>
                </li>
              );
            })}
            {vendors.length === 0 ? <li className="px-4 py-4 text-sm text-muted sm:px-5">Belum ada vendor berstatus deal.</li> : null}
          </ul>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Evaluasi berdua" />
        <div className="p-4 sm:p-5">
          <PostWeddingForm value={wedding.postWeddingNotes} />
        </div>
      </Card>
    </>
  );
}

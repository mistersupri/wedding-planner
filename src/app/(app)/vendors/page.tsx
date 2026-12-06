import Link from "next/link";
import { requireWeddingAccess } from "@/lib/access";
import { getVendorsWithBalance } from "@/server/queries/vendors";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { EmptyState } from "@/components/ui/empty-state";
import { VendorDialog } from "@/features/vendors/vendor-dialog";
import { formatRupiah } from "@/lib/format";
import { vendorStatusLabel } from "@/lib/labels";

export const metadata = { title: "Vendor" };

const tone = { PROSPECT: "neutral", CONTACTED: "neutral", NEGOTIATION: "warn", DEAL: "accent", COMPLETED: "ok", CANCELLED: "neutral" } as const;

export default async function VendorsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { weddingId } = await requireWeddingAccess();
  const { show } = await searchParams;
  const all = await getVendorsWithBalance(weddingId);
  const showDropped = show === "semua";
  const vendors = showDropped ? all : all.filter((v) => v.status !== "CANCELLED");
  const dropped = all.length - all.filter((v) => v.status !== "CANCELLED").length;
  const categories = [...new Set(all.map((v) => v.category))].sort();
  const committed = all.filter((v) => v.status === "DEAL" || v.status === "COMPLETED");
  const owed = committed.reduce((a, v) => a + Math.max(0, v.balance.balance ?? 0), 0);

  return (
    <>
      <PageHeader title="Vendor" actions={<VendorDialog categories={categories} />}>
        {committed.length} vendor terikat kesepakatan · sisa yang harus dibayar ke vendor <span className="num font-medium text-ink">{formatRupiah(owed)}</span>
      </PageHeader>

      {all.length === 0 ? (
        <Card>
          <EmptyState title="Belum ada vendor" action={<VendorDialog categories={categories} />}>
            Catat calon vendor sejak tahap survei agar perbandingan harga tersimpan di satu tempat.
          </EmptyState>
        </Card>
      ) : (
        <Card>
          {/* Desktop: ledger table. Phones get the stacked list below. */}
          <table className="hidden w-full text-sm md:table">
            <caption className="sr-only">Daftar vendor dan saldo pembayaran</caption>
            <thead>
              <tr className="border-b border-line text-left text-[13px] text-muted">
                <th scope="col" className="px-5 py-3 font-medium">Vendor</th>
                <th scope="col" className="px-3 py-3 font-medium">Status</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Kesepakatan</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Dibayar</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Sisa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {vendors.map((v) => (
                <tr key={v.id} className={v.status === "CANCELLED" ? "text-muted" : ""}>
                  <td className="px-5 py-3">
                    <Link href={`/vendors/${v.id}`} className="font-medium text-ink underline-offset-4 hover:text-accent hover:underline">
                      {v.name}
                    </Link>
                    <p className="text-[13px] text-muted">
                      {v.category}
                      {v.packageName ? ` · ${v.packageName}` : ""}
                    </p>
                  </td>
                  <td className="px-3 py-3"><Tag tone={tone[v.status]}>{vendorStatusLabel[v.status]}</Tag></td>
                  <td className="num px-3 py-3 text-right">{v.balance.agreed == null ? "–" : formatRupiah(v.balance.agreed)}</td>
                  <td className="num px-3 py-3 text-right">{v.balance.paid ? formatRupiah(v.balance.paid) : "–"}</td>
                  <td className="num px-5 py-3 text-right font-semibold">{v.balance.balance == null ? "–" : v.balance.balance <= 0 ? <span className="font-medium text-ok">Lunas</span> : formatRupiah(v.balance.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="divide-y divide-line md:hidden">
            {vendors.map((v) => (
              <li key={v.id}>
                <Link href={`/vendors/${v.id}`} className="block px-4 py-3 hover:bg-sunken">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{v.name}</p>
                      <p className="text-[13px] text-muted">{v.category}</p>
                    </div>
                    <Tag tone={tone[v.status]}>{vendorStatusLabel[v.status]}</Tag>
                  </div>
                  {v.balance.agreed != null ? (
                    <dl className="num mt-2 grid grid-cols-3 gap-2 text-[13px]">
                      <div><dt className="text-muted">Sepakat</dt><dd>{formatRupiah(v.balance.agreed)}</dd></div>
                      <div><dt className="text-muted">Dibayar</dt><dd>{formatRupiah(v.balance.paid)}</dd></div>
                      <div><dt className="text-muted">Sisa</dt><dd className="font-semibold">{(v.balance.balance ?? 0) <= 0 ? "Lunas" : formatRupiah(v.balance.balance)}</dd></div>
                    </dl>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
          {dropped > 0 ? (
            <div className="border-t border-line px-4 py-3 text-[13px] sm:px-5">
              <Link href={showDropped ? "/vendors" : "/vendors?show=semua"} className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4 sm:min-h-0">
                {showDropped ? "Sembunyikan vendor yang tidak dipilih" : `Tampilkan ${dropped} vendor pembanding yang tidak dipilih`}
              </Link>
            </div>
          ) : null}
        </Card>
      )}
    </>
  );
}

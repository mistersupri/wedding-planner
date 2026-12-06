import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Mail, MessageCircle, Phone, Globe, AtSign } from "lucide-react";
import { requireWeddingAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { toTx } from "@/server/queries";
import { vendorBalance } from "@/lib/finance";
import { formatDate, formatRupiah } from "@/lib/format";
import { vendorStatusLabel } from "@/lib/labels";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { EmptyState } from "@/components/ui/empty-state";
import { VendorDialog } from "@/features/vendors/vendor-dialog";
import { TransactionDialog } from "@/features/budget/dialogs";
import { TransactionList } from "@/features/budget/transaction-list";
import { UploadDialog } from "@/features/documents/upload-dialog";
import { DocumentList } from "@/features/documents/document-list";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { deleteVendorAction } from "@/server/actions/vendors";
import { waLink, igLink } from "@/features/vendors/contact";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { weddingId } = await requireWeddingAccess();
  const v = await prisma.vendor.findFirst({ where: { id: (await params).id, weddingId }, select: { name: true } });
  return { title: v?.name ?? "Vendor" };
}

export default async function VendorDetail({ params }: { params: Promise<{ id: string }> }) {
  const { weddingId } = await requireWeddingAccess();
  const { id } = await params;
  const vendor = await prisma.vendor.findFirst({
    where: { id, weddingId },
    include: {
      transactions: { include: { category: { select: { name: true } } }, orderBy: [{ paidAt: { sort: "asc", nulls: "last" } }, { dueDate: { sort: "asc", nulls: "last" } }] },
      documents: { include: { transaction: { select: { title: true } } }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!vendor) notFound();

  const [categories, allVendors, members, vendorCats] = await Promise.all([
    prisma.budgetCategory.findMany({ where: { weddingId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.vendor.findMany({ where: { weddingId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.weddingMember.findMany({ where: { weddingId }, include: { user: { select: { name: true } } } }),
    prisma.vendor.findMany({ where: { weddingId }, select: { category: true }, distinct: ["category"] }),
  ]);
  const agreed = vendor.agreedPrice == null ? null : Number(vendor.agreedPrice);
  const bal = vendorBalance(agreed, vendor.transactions.map(toTx));
  const memberName = (mid: string) => members.find((m) => m.id === mid)?.user.name.split(" ")[0] ?? "Anggota";

  return (
    <>
      <Link href="/vendors" className="mb-3 -ml-1 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-ink">
        <ChevronLeft className="size-4" aria-hidden /> Semua vendor
      </Link>
      <PageHeader
        eyebrow={vendor.category}
        title={vendor.name}
        actions={
          <VendorDialog
            categories={vendorCats.map((c) => c.category)}
            vendor={{
              id: vendor.id,
              name: vendor.name,
              category: vendor.category,
              contactName: vendor.contactName,
              phone: vendor.phone,
              email: vendor.email,
              website: vendor.website,
              instagram: vendor.instagram,
              packageName: vendor.packageName,
              agreedPrice: agreed,
              status: vendor.status,
              contractDate: vendor.contractDate?.toISOString() ?? null,
              notes: vendor.notes,
            }}
          />
        }
      >
        <span className="flex flex-wrap items-center gap-2">
          <Tag tone={vendor.status === "CANCELLED" ? "neutral" : vendor.status === "COMPLETED" ? "ok" : "accent"}>{vendorStatusLabel[vendor.status]}</Tag>
          {vendor.packageName ? <span>{vendor.packageName}</span> : null}
          {vendor.contractDate ? <span className="num">· kontrak {formatDate(vendor.contractDate)}</span> : null}
        </span>
      </PageHeader>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <section aria-label="Saldo vendor">
            <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line">
              <div className="bg-surface p-4">
                <dt className="text-[13px] text-muted">Kesepakatan</dt>
                <dd className="num mt-1 font-display text-xl font-semibold sm:text-2xl">{agreed == null ? "Belum ada" : formatRupiah(agreed)}</dd>
              </div>
              <div className="bg-surface p-4">
                <dt className="text-[13px] text-muted">Dibayar</dt>
                <dd className="num mt-1 font-display text-xl font-semibold sm:text-2xl">{formatRupiah(bal.paid)}</dd>
              </div>
              <div className="bg-surface p-4">
                <dt className="text-[13px] text-muted">Sisa</dt>
                <dd className="num mt-1 font-display text-xl font-semibold text-accent sm:text-2xl">{bal.balance == null ? "–" : bal.balance <= 0 ? "Lunas" : formatRupiah(bal.balance)}</dd>
              </div>
            </dl>
            {bal.balance != null && bal.planned > bal.balance ? (
              <p className="mt-2 text-[13px] text-warn">
                Tagihan terjadwal <span className="num">{formatRupiah(bal.planned)}</span> melebihi sisa kesepakatan. Biasanya karena biaya tambahan di luar paket; perbarui harga kesepakatan bila sudah final.
              </p>
            ) : bal.balance != null && bal.balance > bal.planned ? (
              <p className="mt-2 text-[13px] text-muted">
                <span className="num">{formatRupiah(bal.balance - bal.planned)}</span> dari sisa belum dibuatkan transaksi tagihan.
              </p>
            ) : null}
          </section>

          <Card>
            <CardHeader
              title="Riwayat pembayaran"
              action={<TransactionDialog categories={categories} vendors={allVendors} defaults={{ vendorId: vendor.id, status: "PAID", type: "EXPENSE" }} label="Catat pembayaran" />}
            />
            {vendor.transactions.length === 0 ? (
              <EmptyState title="Belum ada pembayaran">Catat DP saat membayar uang muka, lalu cicilan dan pelunasan di sini.</EmptyState>
            ) : (
              <TransactionList rows={vendor.transactions} categories={categories} vendors={allVendors} showVendor={false} />
            )}
          </Card>

          <Card>
            <CardHeader title="Kontrak & dokumen" action={<UploadDialog fixedVendorId={vendor.id} transactions={vendor.transactions.map((t) => ({ id: t.id, name: t.title }))} label="Unggah" />} />
            {vendor.documents.length === 0 ? (
              <EmptyState title="Belum ada dokumen">Simpan kontrak, invoice, dan bukti transfer vendor ini.</EmptyState>
            ) : (
              <DocumentList
                docs={vendor.documents.map((d) => ({
                  id: d.id,
                  name: d.name,
                  originalName: d.originalName,
                  mimeType: d.mimeType,
                  size: Number(d.size),
                  createdAt: d.createdAt.toISOString(),
                  uploader: memberName(d.uploadedById),
                  vendor: null,
                  transaction: d.transaction?.title ?? null,
                  description: d.description,
                }))}
              />
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Kontak" />
            <div className="flex flex-col gap-1 p-3">
              {vendor.contactName ? <p className="px-2 pb-1 text-sm font-medium">{vendor.contactName}</p> : null}
              {vendor.phone ? (
                <>
                  <a href={waLink(vendor.phone)} target="_blank" rel="noopener" className="flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-2 text-sm hover:bg-sunken">
                    <MessageCircle className="size-4 text-muted" aria-hidden /> WhatsApp <span className="num text-muted">{vendor.phone}</span>
                  </a>
                  <a href={`tel:${vendor.phone}`} className="flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-2 text-sm hover:bg-sunken">
                    <Phone className="size-4 text-muted" aria-hidden /> Telepon
                  </a>
                </>
              ) : null}
              {vendor.instagram ? (
                <a href={igLink(vendor.instagram)} target="_blank" rel="noopener" className="flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-2 text-sm hover:bg-sunken">
                  <AtSign className="size-4 text-muted" aria-hidden /> @{vendor.instagram}
                </a>
              ) : null}
              {vendor.email ? (
                <a href={`mailto:${vendor.email}`} className="flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-2 text-sm hover:bg-sunken">
                  <Mail className="size-4 text-muted" aria-hidden /> {vendor.email}
                </a>
              ) : null}
              {vendor.website ? (
                <a href={vendor.website.startsWith("http") ? vendor.website : `https://${vendor.website}`} target="_blank" rel="noopener" className="flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-2 text-sm hover:bg-sunken">
                  <Globe className="size-4 text-muted" aria-hidden /> {vendor.website}
                </a>
              ) : null}
              {!vendor.phone && !vendor.instagram && !vendor.email && !vendor.website ? <p className="px-2 py-2 text-sm text-muted">Belum ada kontak. Tambahkan lewat Ubah data vendor.</p> : null}
            </div>
          </Card>
          {vendor.notes ? (
            <Card>
              <CardHeader title="Catatan" />
              <p className="px-4 py-3 text-sm whitespace-pre-line sm:px-5">{vendor.notes}</p>
            </Card>
          ) : null}
          <div className="rounded-[var(--radius-card)] border border-line p-4">
            <p className="mb-3 text-[13px] text-muted">Menghapus vendor tidak menghapus riwayat transaksinya. Nama vendor dicatat di keterangan transaksi.</p>
            <ConfirmAction action={deleteVendorAction} id={vendor.id} label="Hapus vendor" title={`Hapus ${vendor.name}?`} body="Transaksi dan dokumen tetap tersimpan, hanya tautan ke vendor ini yang dilepas." size="md" />
          </div>
        </div>
      </div>
    </>
  );
}

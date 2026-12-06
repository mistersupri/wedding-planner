import { requireWeddingAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { UploadDialog } from "@/features/documents/upload-dialog";
import { DocumentList } from "@/features/documents/document-list";

export const metadata = { title: "Dokumen" };

export default async function DocumentsPage() {
  const { weddingId } = await requireWeddingAccess();
  const [docs, vendors, txs, members] = await Promise.all([
    prisma.document.findMany({
      where: { weddingId },
      include: { vendor: { select: { name: true } }, transaction: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.vendor.findMany({ where: { weddingId, status: { not: "CANCELLED" } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.financialTransaction.findMany({ where: { weddingId, status: "PAID" }, select: { id: true, title: true }, orderBy: { paidAt: "desc" } }),
    prisma.weddingMember.findMany({ where: { weddingId }, include: { user: { select: { name: true } } } }),
  ]);
  const who = (id: string) => members.find((m) => m.id === id)?.user.name.split(" ")[0] ?? "Anggota";
  const rows = docs.map((d) => ({
    id: d.id,
    name: d.name,
    originalName: d.originalName,
    mimeType: d.mimeType,
    size: Number(d.size),
    createdAt: d.createdAt.toISOString(),
    uploader: who(d.uploadedById),
    vendor: d.vendor?.name ?? null,
    transaction: d.transaction?.title ?? null,
    description: d.description,
  }));
  const upload = <UploadDialog vendors={vendors} transactions={txs.map((t) => ({ id: t.id, name: t.title }))} />;

  return (
    <>
      <PageHeader title="Dokumen" actions={upload}>
        File disimpan privat di server dan hanya bisa dibuka setelah masuk. Tidak ada tautan publik.
      </PageHeader>
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="Belum ada dokumen" action={upload}>
            Mulai dari yang paling sering dicari: kontrak Tiga Dara, bukti DP, dan berkas N1 sampai N4 untuk KUA.
          </EmptyState>
        ) : (
          <DocumentList docs={rows} />
        )}
      </Card>
    </>
  );
}

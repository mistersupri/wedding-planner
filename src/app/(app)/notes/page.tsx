import Link from "next/link";
import { NoteStatus } from "@prisma/client";
import { formatDistanceToNow } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { requireWeddingAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { EmptyState } from "@/components/ui/empty-state";
import { NoteDialog } from "@/features/notes/note-dialog";
import { BulkBar, BulkProvider, RowCheck } from "@/features/bulk/bulk";
import { noteStatusLabel } from "@/lib/labels";

export const metadata = { title: "Catatan & Keputusan" };

const order: NoteStatus[] = ["DISCUSSION", "DRAFT", "APPROVED", "ARCHIVED"];
const tone = { DRAFT: "neutral", DISCUSSION: "warn", APPROVED: "ok", ARCHIVED: "neutral" } as const;

export default async function NotesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { weddingId } = await requireWeddingAccess();
  const sp = await searchParams;
  const filter = order.includes(sp.status as NoteStatus) ? (sp.status as NoteStatus) : null;
  const [notes, counts] = await Promise.all([
    prisma.note.findMany({
      where: { weddingId, status: filter ?? { not: "ARCHIVED" } },
      include: { author: { include: { user: { select: { name: true } } } } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.note.groupBy({ by: ["status"], where: { weddingId }, _count: true }),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <BulkProvider entity="note" noun="catatan">
      <PageHeader title="Catatan & Keputusan" actions={<NoteDialog />}>
        Tempat diskusi berdua: ide, pertanyaan untuk vendor, dan keputusan yang sudah disepakati.
      </PageHeader>

      <nav aria-label="Saring catatan" className="mb-6 flex flex-wrap gap-1">
        <Link href="/notes" aria-current={!filter ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-[var(--radius-control)] px-3 text-[13px] ${!filter ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:bg-sunken"}`}>
          Aktif
        </Link>
        {order.map((s) => (
          <Link key={s} href={`/notes?status=${s}`} aria-current={filter === s ? "page" : undefined} className={`inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] px-3 text-[13px] ${filter === s ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:bg-sunken"}`}>
            {noteStatusLabel[s]} <span className="num">{count(s)}</span>
          </Link>
        ))}
      </nav>

      <BulkBar />

      {notes.length === 0 ? (
        <Card>
          <EmptyState title={filter ? `Tidak ada catatan berstatus ${noteStatusLabel[filter].toLowerCase()}` : "Belum ada catatan"} action={<NoteDialog />} />
        </Card>
      ) : (
        <div className="columns-1 gap-5 md:columns-2">
          {notes.map((n) => (
            <Card key={n.id} as="article" className={`mb-5 break-inside-avoid ${n.status === "APPROVED" ? "border-ok/40" : ""}`}>
              <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="pt-1"><RowCheck id={n.id} label={n.title} /></span>
                  <h2 className="font-display text-xl leading-snug font-semibold">{n.title}</h2>
                </div>
                <Tag tone={tone[n.status]}>{noteStatusLabel[n.status]}</Tag>
              </div>
              <p className="line-clamp-[10] px-4 pt-2 text-sm whitespace-pre-line sm:px-5">{n.content}</p>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line px-4 py-1.5 sm:px-5">
                <span className="text-[12px] text-muted">
                  {n.author.user.name.split(" ")[0]} · diubah {formatDistanceToNow(n.updatedAt, { addSuffix: true, locale: idLocale })}
                </span>
                <NoteDialog note={{ id: n.id, title: n.title, content: n.content, status: n.status }} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </BulkProvider>
  );
}

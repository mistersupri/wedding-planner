import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requireWeddingAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClass } from "@/components/ui/button";
import { CommitteeDialog, type CommitteeValues } from "@/features/committee/committee-dialog";
import { IoMenu } from "@/features/io/io-menu";
import { BulkBar, BulkProvider, RowCheck, SelectAll } from "@/features/bulk/bulk";
import { sideLabels } from "@/lib/labels";

export const metadata = { title: "Kepanitiaan" };

type SP = { q?: string; side?: string };
const sel = "min-h-11 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[15px] font-normal";

export default async function CommitteePage({ searchParams }: { searchParams: Promise<SP> }) {
  const { wedding, weddingId } = await requireWeddingAccess();
  const sp = await searchParams;
  const sides = sideLabels(wedding.partnerOne, wedding.partnerTwo);

  const where: Prisma.CommitteeMemberWhereInput = { weddingId };
  if (sp.side && sp.side in sides) where.side = sp.side as keyof typeof sides;
  if (sp.q) where.OR = [{ fullName: { contains: sp.q, mode: "insensitive" } }, { workType: { contains: sp.q, mode: "insensitive" } }, { workDescription: { contains: sp.q, mode: "insensitive" } }, { relation: { contains: sp.q, mode: "insensitive" } }];

  const [members, allTypes] = await Promise.all([
    prisma.committeeMember.findMany({ where, orderBy: [{ workType: "asc" }, { fullName: "asc" }] }),
    prisma.committeeMember.findMany({ where: { weddingId }, select: { workType: true }, distinct: ["workType"], orderBy: { workType: "asc" } }),
  ]);
  const workTypes = allTypes.map((t) => t.workType);
  const filtered = Boolean(sp.q || sp.side);
  const values = (c: (typeof members)[number]): CommitteeValues => ({ id: c.id, workType: c.workType, workDescription: c.workDescription, fullName: c.fullName, side: c.side, relation: c.relation });
  const ids = members.map((m) => m.id);

  return (
    <>
      <PageHeader title="Kepanitiaan" actions={<><IoMenu entity="committee" noun="panitia" /><CommitteeDialog sides={sides} workTypes={workTypes} /></>}>
        {members.length} orang untuk {workTypes.length} jenis pekerjaan pada hari acara.
      </PageHeader>

      <form method="get" role="search" aria-label="Saring panitia" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto] lg:items-end">
        <label className="flex flex-col gap-1.5 text-[13px] font-medium sm:col-span-2 lg:col-span-1">
          Cari
          <input name="q" defaultValue={sp.q} placeholder="Nama, pekerjaan, atau relasi" className={sel} />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          Pihak
          <select name="side" defaultValue={sp.side ?? ""} className={sel}>
            <option value="">Semua pihak</option>
            {Object.entries(sides).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <button type="submit" className={buttonClass("secondary")}>Terapkan</button>
          {filtered ? <Link href="/committee" className={buttonClass("ghost")}>Reset</Link> : null}
        </div>
      </form>

      {members.length === 0 ? (
        <Card>
          <EmptyState title={filtered ? "Tidak ada panitia yang cocok" : "Belum ada panitia"} action={filtered ? <Link href="/committee" className={buttonClass("secondary")}>Hapus filter</Link> : <CommitteeDialog sides={sides} workTypes={workTypes} />}>
            {filtered ? "Coba ubah kata kunci atau filter." : "Catat siapa mengerjakan apa: penerima tamu, konsumsi, dokumentasi, parkir, dan seterusnya."}
          </EmptyState>
        </Card>
      ) : (
        <BulkProvider entity="committee" noun="panitia">
          <BulkBar />
          <Card>
            <table className="hidden w-full text-sm md:table">
              <caption className="sr-only">Daftar kepanitiaan acara</caption>
              <thead>
                <tr className="border-b border-line text-left text-[13px] text-muted">
                  <th scope="col" className="w-12 px-5 py-3"><SelectAll ids={ids} label="semua panitia" /></th>
                  <th scope="col" className="px-3 py-3 font-medium">Jenis pekerjaan</th>
                  <th scope="col" className="px-3 py-3 font-medium">Deskripsi pekerjaan</th>
                  <th scope="col" className="px-3 py-3 font-medium">Nama lengkap</th>
                  <th scope="col" className="px-3 py-3 font-medium">Pihak</th>
                  <th scope="col" className="px-3 py-3 font-medium">Relasi</th>
                  <th scope="col" className="w-14 px-3 py-3"><span className="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {members.map((c) => (
                  <tr key={c.id} className="align-top">
                    <td className="px-5 py-2"><RowCheck id={c.id} label={c.fullName} /></td>
                    <td className="px-3 py-3 font-medium">{c.workType}</td>
                    <td className="max-w-sm px-3 py-3 text-muted">{c.workDescription ?? "–"}</td>
                    <td className="px-3 py-3">{c.fullName}</td>
                    <td className="px-3 py-3 text-muted">{sides[c.side]}</td>
                    <td className="px-3 py-3 text-muted">{c.relation ?? "–"}</td>
                    <td className="px-3 py-1"><CommitteeDialog member={values(c)} sides={sides} workTypes={workTypes} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-line md:hidden">
              {members.map((c) => (
                <li key={c.id} className="flex items-start gap-3 px-4 py-3">
                  <RowCheck id={c.id} label={c.fullName} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-muted">{c.workType}</p>
                    <p className="font-medium">{c.fullName}</p>
                    <p className="text-[13px] text-muted">{[sides[c.side], c.relation].filter(Boolean).join(" · ")}</p>
                    {c.workDescription ? <p className="mt-1 text-[13px]">{c.workDescription}</p> : null}
                  </div>
                  <CommitteeDialog member={values(c)} sides={sides} workTypes={workTypes} />
                </li>
              ))}
            </ul>
          </Card>
        </BulkProvider>
      )}
    </>
  );
}

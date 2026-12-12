import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requireWeddingAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClass } from "@/components/ui/button";
import { GuestDialog, type GuestValues } from "@/features/guests/guest-dialog";
import { IoMenu } from "@/features/io/io-menu";
import { BulkBar, BulkProvider, RowCheck, SelectAll } from "@/features/bulk/bulk";
import { enumOptions, rsvpLabel, sideLabels } from "@/lib/labels";

export const metadata = { title: "Daftar Tamu" };

type SP = { q?: string; side?: string; rsvp?: string };
const rsvpTone = { PENDING: "neutral", CONFIRMED: "ok", DECLINED: "danger" } as const;

const sel = "min-h-11 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[15px] font-normal";

export default async function GuestsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { wedding, weddingId } = await requireWeddingAccess();
  const sp = await searchParams;
  const sides = sideLabels(wedding.partnerOne, wedding.partnerTwo);

  const where: Prisma.GuestWhereInput = { weddingId };
  if (sp.side && sp.side in sides) where.side = sp.side as keyof typeof sides;
  if (sp.rsvp && sp.rsvp in rsvpLabel) where.rsvp = sp.rsvp as keyof typeof rsvpLabel;
  if (sp.q) where.OR = [{ name: { contains: sp.q, mode: "insensitive" } }, { relation: { contains: sp.q, mode: "insensitive" } }, { phone: { contains: sp.q } }];

  const [guests, totals] = await Promise.all([
    prisma.guest.findMany({ where, orderBy: [{ side: "asc" }, { name: "asc" }] }),
    prisma.guest.groupBy({ by: ["rsvp"], where: { weddingId }, _count: true, _sum: { pax: true } }),
  ]);
  const sum = (r?: string) => totals.filter((t) => !r || t.rsvp === r).reduce((a, t) => a + (t._sum.pax ?? 0), 0);
  const count = totals.reduce((a, t) => a + t._count, 0);
  const filtered = Boolean(sp.q || sp.side || sp.rsvp);
  const values = (g: (typeof guests)[number]): GuestValues => ({ id: g.id, name: g.name, side: g.side, relation: g.relation, phone: g.phone, pax: g.pax, rsvp: g.rsvp, notes: g.notes });
  const ids = guests.map((g) => g.id);

  const figures = [
    { label: "Total undangan", value: count, note: "Baris tamu" },
    { label: "Total orang", value: sum(), note: "Jumlah orang di semua baris" },
    { label: "Hadir", value: sum("CONFIRMED"), note: "Orang, sudah konfirmasi" },
    { label: "Belum konfirmasi", value: sum("PENDING"), note: "Orang, menunggu jawaban" },
  ];

  return (
    <>
      <PageHeader title="Daftar Tamu" actions={<><IoMenu entity="guests" noun="tamu" /><GuestDialog sides={sides} /></>}>
        Dasar untuk menghitung porsi katering, souvenir, dan undangan.
      </PageHeader>

      <dl className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line lg:grid-cols-4">
        {figures.map((f) => (
          <div key={f.label} className="bg-surface p-4 sm:p-5">
            <dt className="text-[13px] text-muted">{f.label}</dt>
            <dd className="num mt-1 font-display text-[26px] leading-tight font-semibold">{f.value.toLocaleString("id-ID")}</dd>
            <p className="mt-1 text-[12px] text-muted">{f.note}</p>
          </div>
        ))}
      </dl>

      <form method="get" role="search" aria-label="Saring tamu" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto] lg:items-end">
        <label className="flex flex-col gap-1.5 text-[13px] font-medium sm:col-span-2 lg:col-span-1">
          Cari
          <input name="q" defaultValue={sp.q} placeholder="Nama, relasi, atau no. HP" className={`${sel} text-[15px]`} />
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
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          RSVP
          <select name="rsvp" defaultValue={sp.rsvp ?? ""} className={sel}>
            <option value="">Semua</option>
            {enumOptions(rsvpLabel).map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <button type="submit" className={buttonClass("secondary")}>Terapkan</button>
          {filtered ? <Link href="/guests" className={buttonClass("ghost")}>Reset</Link> : null}
        </div>
      </form>

      {guests.length === 0 ? (
        <Card>
          <EmptyState title={filtered ? "Tidak ada tamu yang cocok" : "Belum ada tamu"} action={filtered ? <Link href="/guests" className={buttonClass("secondary")}>Hapus filter</Link> : <GuestDialog sides={sides} />}>
            {filtered ? "Coba ubah kata kunci atau filter." : "Tambahkan satu per satu, atau impor dari Excel lewat tombol di atas."}
          </EmptyState>
        </Card>
      ) : (
        <BulkProvider entity="guest" noun="tamu">
          <BulkBar />
          <Card>
            <table className="hidden w-full text-sm md:table">
              <caption className="sr-only">Daftar tamu undangan</caption>
              <thead>
                <tr className="border-b border-line text-left text-[13px] text-muted">
                  <th scope="col" className="w-12 px-5 py-3"><SelectAll ids={ids} label="semua tamu" /></th>
                  <th scope="col" className="px-3 py-3 font-medium">Nama</th>
                  <th scope="col" className="px-3 py-3 font-medium">Pihak</th>
                  <th scope="col" className="px-3 py-3 font-medium">Relasi</th>
                  <th scope="col" className="px-3 py-3 font-medium">No. HP</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Orang</th>
                  <th scope="col" className="px-3 py-3 font-medium">RSVP</th>
                  <th scope="col" className="w-14 px-3 py-3"><span className="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {guests.map((g) => (
                  <tr key={g.id}>
                    <td className="px-5 py-2"><RowCheck id={g.id} label={g.name} /></td>
                    <td className="px-3 py-2">
                      <p className="font-medium">{g.name}</p>
                      {g.notes ? <p className="line-clamp-1 text-[13px] text-muted">{g.notes}</p> : null}
                    </td>
                    <td className="px-3 py-2 text-muted">{sides[g.side]}</td>
                    <td className="px-3 py-2 text-muted">{g.relation ?? "–"}</td>
                    <td className="num px-3 py-2 text-muted">{g.phone ?? "–"}</td>
                    <td className="num px-3 py-2 text-right">{g.pax}</td>
                    <td className="px-3 py-2"><Tag tone={rsvpTone[g.rsvp]}>{rsvpLabel[g.rsvp]}</Tag></td>
                    <td className="px-3 py-1"><GuestDialog guest={values(g)} sides={sides} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-line md:hidden">
              {guests.map((g) => (
                <li key={g.id} className="flex items-start gap-3 px-4 py-3">
                  <RowCheck id={g.id} label={g.name} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{g.name}</p>
                    <p className="text-[13px] text-muted">{[sides[g.side], g.relation].filter(Boolean).join(" · ")}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px]">
                      <Tag tone={rsvpTone[g.rsvp]}>{rsvpLabel[g.rsvp]}</Tag>
                      <span className="num text-muted">{g.pax} orang</span>
                    </p>
                  </div>
                  <GuestDialog guest={values(g)} sides={sides} />
                </li>
              ))}
            </ul>
          </Card>
        </BulkProvider>
      )}
    </>
  );
}

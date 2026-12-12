import Link from "next/link";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Check } from "lucide-react";
import { requireWeddingAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ScheduleDialog, type ScheduleValues } from "@/features/timeline/schedule-dialog";
import { toggleScheduleAction } from "@/server/actions/timeline";
import { BulkBar, BulkProvider, RowCheck, SelectToggle } from "@/features/bulk/bulk";
import { daysUntil } from "@/lib/finance";
import { formatDateLong } from "@/lib/format";

export const metadata = { title: "Timeline & Rundown" };

function values(s: { id: string; title: string; description: string | null; type: "PREPARATION" | "WEDDING_DAY"; startAt: Date; endAt: Date | null; location: string | null; picName: string | null; picPhone: string | null }): ScheduleValues {
  return { ...s, startAt: s.startAt.toISOString(), endAt: s.endAt?.toISOString() ?? null };
}

const hm = (d: Date) => format(d, "HH.mm");

export default async function TimelinePage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { wedding, weddingId } = await requireWeddingAccess();
  const view = (await searchParams).view === "rundown" ? "rundown" : "persiapan";
  const items = await prisma.eventSchedule.findMany({
    where: { weddingId, type: view === "rundown" ? "WEDDING_DAY" : "PREPARATION" },
    orderBy: [{ startAt: "asc" }, { sortOrder: "asc" }],
  });
  const now = new Date();

  const months = new Map<string, typeof items>();
  for (const it of items) {
    const k = format(it.startAt, "MMMM yyyy", { locale: idLocale });
    months.set(k, [...(months.get(k) ?? []), it]);
  }
  const weddingStart = new Date(wedding.weddingDate);
  weddingStart.setHours(7, 0, 0, 0);

  return (
    <BulkProvider entity="schedule" noun="jadwal" toggleMode>
      <PageHeader
        title="Timeline & Rundown"
        actions={
          <>
            <SelectToggle />
            {view === "rundown" ? <ScheduleDialog defaultType="WEDDING_DAY" defaultStart={weddingStart.toISOString()} /> : <ScheduleDialog />}
          </>
        }
      >
        <span className="num">{formatDateLong(wedding.weddingDate)}</span>
        {wedding.venue ? ` · ${wedding.venue}` : ""}
      </PageHeader>

      <nav aria-label="Tampilan timeline" className="mb-6 inline-flex rounded-[var(--radius-control)] border border-line-strong p-0.5">
        {[
          { key: "persiapan", label: "Persiapan" },
          { key: "rundown", label: "Rundown hari H" },
        ].map((t) => (
          <Link
            key={t.key}
            href={t.key === "rundown" ? "/timeline?view=rundown" : "/timeline"}
            aria-current={view === t.key ? "page" : undefined}
            className={`inline-flex min-h-10 items-center rounded-[3px] px-4 text-sm ${view === t.key ? "bg-accent text-accent-ink font-medium" : "text-ink hover:bg-sunken"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <BulkBar />

      {view === "rundown" ? (
        items.length === 0 ? (
          <Card>
            <EmptyState title="Rundown belum disusun" action={<ScheduleDialog defaultType="WEDDING_DAY" defaultStart={weddingStart.toISOString()} />}>
              Draft rundown akad dan resepsi biasanya datang dari WO setelah technical meeting. Masukkan per agenda di sini supaya keluarga dan PIC bisa melihat jam yang sama.
            </EmptyState>
          </Card>
        ) : (
          <Card>
            <ol>
              {items.map((it, i) => (
                <li key={it.id} className={`flex items-start gap-3 px-4 py-4 sm:px-5 ${i ? "border-t border-line" : ""}`}>
                  <RowCheck id={it.id} label={it.title} />
                  <div className="grid min-w-0 flex-1 grid-cols-[4.5rem_1fr] gap-4 sm:grid-cols-[6rem_1fr]">
                  <div className="num font-display text-2xl leading-none font-semibold text-accent sm:text-[28px]">
                    {hm(it.startAt)}
                    {it.endAt ? <span className="mt-1 block font-sans text-[12px] font-normal text-muted">s.d. {hm(it.endAt)}</span> : null}
                  </div>
                  <div className="min-w-0">
                    <ScheduleDialog item={values(it)} />
                    {it.description ? <p className="mt-0.5 text-[13px] whitespace-pre-line text-muted">{it.description}</p> : null}
                    <p className="mt-1 text-[13px] text-muted">
                      {[it.location, it.picName ? `PIC ${it.picName}` : null].filter(Boolean).join(" · ")}
                      {it.picPhone ? (
                        <>
                          {" · "}
                          <a href={`tel:${it.picPhone}`} className="num underline underline-offset-4">{it.picPhone}</a>
                        </>
                      ) : null}
                    </p>
                  </div>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        )
      ) : items.length === 0 ? (
        <Card>
          <EmptyState title="Belum ada jadwal persiapan" action={<ScheduleDialog />}>
            Catat fitting, technical meeting, pelunasan, dan pengiriman barang.
          </EmptyState>
        </Card>
      ) : (
        <div className="flex flex-col gap-8">
          {[...months.entries()].map(([month, list]) => (
            <section key={month} aria-label={month}>
              <h2 className="mb-3 font-display text-2xl font-semibold capitalize">{month}</h2>
              <Card>
                <ul className="divide-y divide-line">
                  {list.map((it) => {
                    const d = daysUntil(it.startAt, now);
                    const late = !it.isCompleted && d < 0;
                    return (
                      <li key={it.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                        <RowCheck id={it.id} label={it.title} />
                        <form action={toggleScheduleAction}>
                          <input type="hidden" name="id" value={it.id} />
                          <button type="submit" aria-label={it.isCompleted ? `Tandai belum: ${it.title}` : `Tandai selesai: ${it.title}`} aria-pressed={it.isCompleted} className="-m-2.5 inline-flex size-11 items-center justify-center">
                            <span aria-hidden className={`inline-flex size-[18px] items-center justify-center rounded-[3px] border-[1.5px] ${it.isCompleted ? "border-ok bg-ok text-surface" : "border-line-strong bg-surface"}`}>
                              {it.isCompleted ? <Check className="size-3.5" strokeWidth={3} /> : null}
                            </span>
                          </button>
                        </form>
                        <div className="num w-12 shrink-0 text-center leading-none">
                          <span className="block font-display text-2xl font-semibold">{format(it.startAt, "d")}</span>
                          <span className="text-[12px] text-muted">{format(it.startAt, "EEE", { locale: idLocale })}</span>
                        </div>
                        <div className={`min-w-0 flex-1 ${it.isCompleted ? "opacity-70" : ""}`}>
                          <ScheduleDialog item={values(it)} />
                          <p className="text-[13px] text-muted">
                            {late ? <span className="font-medium text-danger">Lewat {-d} hari · </span> : null}
                            {[it.location, it.picName ? `PIC ${it.picName}` : null, it.description].filter(Boolean).join(" · ") || "Tanpa keterangan"}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}
    </BulkProvider>
  );
}

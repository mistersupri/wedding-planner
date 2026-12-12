import { Prisma } from "@prisma/client";
import { requireWeddingAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { getMembers } from "@/server/queries";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClass } from "@/components/ui/button";
import { TaskDialog } from "@/features/checklist/task-dialog";
import { IoMenu } from "@/features/io/io-menu";
import { BulkBar, BulkProvider, RowCheck, SelectToggle } from "@/features/bulk/bulk";
import { DueLabel } from "@/features/shared-due";
import { toggleTaskAction } from "@/server/actions/tasks";
import { enumOptions, taskCategoryLabel, taskPriorityLabel, taskStatusLabel } from "@/lib/labels";
import { ProgressBar } from "@/features/dashboard/meter";
import { Check } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Checklist" };

type SP = { q?: string; status?: string; category?: string; pic?: string };

const statusTone = { TODO: "neutral", IN_PROGRESS: "accent", COMPLETED: "ok", CANCELLED: "neutral" } as const;

export default async function ChecklistPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { weddingId } = await requireWeddingAccess();
  const sp = await searchParams;
  const status = sp.status ?? "open";

  const where: Prisma.TaskWhereInput = { weddingId };
  if (status === "open") where.status = { in: ["TODO", "IN_PROGRESS"] };
  else if (status in taskStatusLabel) where.status = status as keyof typeof taskStatusLabel;
  if (sp.category && sp.category in taskCategoryLabel) where.category = sp.category as keyof typeof taskCategoryLabel;
  if (sp.pic === "none") where.assigneeId = null;
  else if (sp.pic) where.assigneeId = sp.pic;
  if (sp.q) where.OR = [{ title: { contains: sp.q, mode: "insensitive" } }, { description: { contains: sp.q, mode: "insensitive" } }];

  const [tasks, members, counts] = await Promise.all([
    prisma.task.findMany({
      where,
      include: { assignee: { include: { user: { select: { name: true } } } } },
      orderBy: [{ status: "asc" }, { dueDate: { sort: "asc", nulls: "last" } }, { priority: "desc" }, { createdAt: "asc" }],
    }),
    getMembers(weddingId),
    prisma.task.groupBy({ by: ["status"], where: { weddingId }, _count: true }),
  ]);
  const memberOpts = members.map((m) => ({ id: m.id, name: m.user.name }));
  const c = (s: string) => counts.find((x) => x.status === s)?._count ?? 0;
  const done = c("COMPLETED");
  const active = done + c("TODO") + c("IN_PROGRESS");
  const filtered = Boolean(sp.q || sp.category || sp.pic || status !== "open");
  const now = new Date();

  // Group by category so the list reads like the paper checklist it replaces.
  const groups = new Map<string, typeof tasks>();
  for (const t of tasks) groups.set(t.category, [...(groups.get(t.category) ?? []), t]);

  return (
    <BulkProvider entity="task" noun="tugas" toggleMode>
      <PageHeader title="Checklist" actions={<><IoMenu entity="tasks" noun="tugas" /><SelectToggle /><TaskDialog members={memberOpts} /></>}>
        <div className="flex max-w-sm items-center gap-3">
          <span className="num shrink-0">
            {done} dari {active} selesai
          </span>
          <ProgressBar value={active ? done / active : 0} label="Progres checklist" />
        </div>
      </PageHeader>

      <form method="get" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto] lg:items-end" role="search" aria-label="Saring tugas">
        <label className="flex flex-col gap-1.5 text-[13px] font-medium sm:col-span-2 lg:col-span-1">
          Cari
          <input name="q" defaultValue={sp.q} placeholder="Judul atau catatan" className="min-h-11 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[15px] font-normal" />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          Status
          <select name="status" defaultValue={status} className="min-h-11 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[15px] font-normal">
            <option value="open">Belum selesai</option>
            <option value="all">Semua</option>
            {enumOptions(taskStatusLabel).map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          Kategori
          <select name="category" defaultValue={sp.category ?? ""} className="min-h-11 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[15px] font-normal">
            <option value="">Semua kategori</option>
            {enumOptions(taskCategoryLabel).map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          PIC
          <select name="pic" defaultValue={sp.pic ?? ""} className="min-h-11 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[15px] font-normal">
            <option value="">Semua</option>
            {memberOpts.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
            <option value="none">Belum ada PIC</option>
          </select>
        </label>
        <div className="flex gap-2">
          <button type="submit" className={buttonClass("secondary")}>Terapkan</button>
          {filtered ? <Link href="/checklist" className={buttonClass("ghost")}>Reset</Link> : null}
        </div>
      </form>

      <BulkBar />

      {tasks.length === 0 ? (
        <Card>
          {filtered ? (
            <EmptyState title="Tidak ada tugas yang cocok" action={<Link href="/checklist" className={buttonClass("secondary")}>Hapus filter</Link>}>
              Coba ubah kata kunci atau filter.
            </EmptyState>
          ) : (
            <EmptyState title="Semua tugas sudah selesai" action={<TaskDialog members={memberOpts} triggerLabel="Tambah tugas baru" />}>
              Tidak ada tugas terbuka. Lihat status &ldquo;Semua&rdquo; untuk melihat riwayat.
            </EmptyState>
          )}
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          {[...groups.entries()].map(([cat, list]) => (
            <Card key={cat}>
              <h2 className="flex items-baseline justify-between border-b border-line px-4 py-3 sm:px-5">
                <span className="font-display text-xl font-semibold">{taskCategoryLabel[cat as keyof typeof taskCategoryLabel]}</span>
                <span className="num text-[13px] text-muted">{list.length} tugas</span>
              </h2>
              <ul className="divide-y divide-line">
                {list.map((t) => {
                  const completed = t.status === "COMPLETED";
                  return (
                    <li key={t.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                      <RowCheck id={t.id} label={t.title} />
                      <form action={toggleTaskAction}>
                        <input type="hidden" name="id" value={t.id} />
                        <button
                          type="submit"
                          aria-label={completed ? `Buka lagi: ${t.title}` : `Tandai selesai: ${t.title}`}
                          aria-pressed={completed}
                          className="-m-2.5 inline-flex size-11 items-center justify-center"
                        >
                          <span aria-hidden className={`inline-flex size-[18px] items-center justify-center rounded-[3px] border-[1.5px] ${completed ? "border-ok bg-ok text-surface" : "border-line-strong bg-surface"}`}>
                            {completed ? <Check className="size-3.5" strokeWidth={3} /> : null}
                          </span>
                        </button>
                      </form>
                      <div className={`min-w-0 flex-1 ${completed || t.status === "CANCELLED" ? "opacity-70" : ""}`}>
                        <TaskDialog
                          members={memberOpts}
                          task={{
                            id: t.id,
                            title: t.title,
                            description: t.description,
                            category: t.category,
                            status: t.status,
                            priority: t.priority,
                            dueDate: t.dueDate?.toISOString() ?? null,
                            assigneeId: t.assigneeId,
                          }}
                        />
                        {t.description ? <p className="mt-0.5 line-clamp-2 text-[13px] text-muted">{t.description}</p> : null}
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                          <DueLabel date={t.dueDate} done={completed} now={now} />
                          <span className="text-muted">· {t.assignee ? t.assignee.user.name.split(" ")[0] : "Belum ada PIC"}</span>
                          {t.status !== "TODO" ? <Tag tone={statusTone[t.status]}>{taskStatusLabel[t.status]}</Tag> : null}
                          {t.priority === "URGENT" || t.priority === "HIGH" ? <Tag tone={t.priority === "URGENT" ? "danger" : "warn"}>{taskPriorityLabel[t.priority]}</Tag> : null}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </BulkProvider>
  );
}

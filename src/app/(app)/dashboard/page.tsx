import Link from "next/link";
import { requireWeddingAccess } from "@/lib/access";
import { getBudgetSummary, getDashboard } from "@/server/queries";
import { daysUntil } from "@/lib/finance";
import { formatDateLong, formatRupiah, formatRupiahShort, formatDate } from "@/lib/format";
import { describeActivity } from "@/lib/activity";
import { taskPriorityLabel } from "@/lib/labels";
import { Card, CardHeader } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { BudgetMeter, ProgressBar } from "@/features/dashboard/meter";
import { DueLabel } from "@/features/shared-due";
import { dismissReminderAction, toggleTaskAction } from "@/server/actions/tasks";
import { formatDistanceToNow } from "date-fns";
import { id as idLocale } from "date-fns/locale";

export const metadata = { title: "Ringkasan" };

function Countdown({ days }: { days: number }) {
  if (days > 0)
    return (
      <>
        <span className="sr-only">{days} hari lagi menuju hari H</span>
        <span aria-hidden>H-{days}</span>
      </>
    );
  if (days === 0) return <>Hari H</>;
  return <>H+{-days}</>;
}

export default async function DashboardPage() {
  const { wedding, weddingId, memberId, user } = await requireWeddingAccess();
  const [d, budget] = await Promise.all([getDashboard(weddingId, memberId), getBudgetSummary(weddingId, wedding.totalBudget)]);
  const days = daysUntil(wedding.weddingDate, d.now, wedding.timezone);
  const progress = d.totalActive ? d.completed / d.totalActive : 0;

  return (
    <>
      {/* Focal point: the countdown, set like the date line of a printed invitation. */}
      <section aria-labelledby="countdown" className="mb-10">
        <p className="text-[13px] text-muted">Halo, {user.name.split(" ")[0]}</p>
        <div className="rule-double mt-3" aria-hidden />
        <div className="flex flex-col gap-6 py-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 id="countdown" className="num font-display text-[72px] leading-[0.9] font-semibold text-accent sm:text-[96px]">
              <Countdown days={days} />
            </h1>
            <p className="mt-3 font-display text-2xl leading-snug text-ink">{wedding.title}</p>
            <p className="text-sm text-muted">
              <span className="num">{formatDateLong(wedding.weddingDate)}</span>
              {wedding.venue ? ` · ${wedding.venue}` : ""}
            </p>
          </div>
          <div className="w-full md:max-w-xs">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium">Checklist</span>
              <span className="num text-sm text-muted">
                {d.completed} dari {d.totalActive} selesai
              </span>
            </div>
            <div className="mt-2">
              <ProgressBar value={progress} label="Progres checklist" />
            </div>
            {days < 0 ? (
              <Link href="/rekap" className="mt-3 inline-block text-sm font-medium text-accent underline underline-offset-4">
                Buka rekap pasca acara
              </Link>
            ) : null}
          </div>
        </div>
        <div className="rule-double" aria-hidden />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader title="Anggaran" action={<Link href="/budget" className="text-sm font-medium text-accent underline-offset-4 hover:underline">Detail anggaran</Link>} />
          <div className="p-4 sm:p-5">
            {budget.totalBudget == null ? (
              <EmptyState title="Total anggaran belum diisi" action={<ButtonLink href="/budget" variant="secondary">Isi total anggaran</ButtonLink>}>
                Isi total anggaran supaya sisa dana bisa dihitung. Sementara ini sudah dibayar <span className="num">{formatRupiah(budget.paidExpenses)}</span>.
              </EmptyState>
            ) : (
              <>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                  <div>
                    <dt className="text-[13px] text-muted">Total anggaran</dt>
                    <dd className="num mt-0.5 font-display text-2xl font-semibold" title={formatRupiah(budget.totalBudget)}>{formatRupiahShort(budget.totalBudget)}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-muted">Sudah dibayar</dt>
                    <dd className="num mt-0.5 font-display text-2xl font-semibold" title={formatRupiah(budget.paidExpenses)}>{formatRupiahShort(budget.paidExpenses)}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-muted">Belum dibayar</dt>
                    <dd className="num mt-0.5 font-display text-2xl font-semibold" title={formatRupiah(budget.outstandingPayment)}>{formatRupiahShort(budget.outstandingPayment)}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-muted">Sisa setelah kewajiban</dt>
                    <dd className={`num mt-0.5 font-display text-2xl font-semibold ${budget.availableAfterCommitments! < 0 ? "text-danger" : ""}`} title={formatRupiah(budget.availableAfterCommitments)}>
                      {formatRupiahShort(budget.availableAfterCommitments!)}
                    </dd>
                  </div>
                </dl>
                <div className="mt-5">
                  <BudgetMeter total={budget.totalBudget} paid={budget.paidExpenses} outstanding={budget.outstandingPayment} />
                </div>
              </>
            )}
          </div>
          <div className="border-t border-line">
            <h3 className="px-4 pt-4 text-sm font-semibold sm:px-5">Pembayaran berikutnya</h3>
            {d.duePayments.length === 0 ? (
              <p className="px-4 pt-1 pb-4 text-sm text-muted sm:px-5">Tidak ada tagihan yang belum dibayar.</p>
            ) : (
              <ul className="divide-y divide-line">
                {d.duePayments.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{t.title}</p>
                      <p className="text-[13px]">
                        {t.vendor ? <span className="text-muted">{t.vendor.name} · </span> : null}
                        <DueLabel date={t.dueDate} now={d.now} />
                      </p>
                    </div>
                    <span className="num shrink-0 text-sm font-semibold">{formatRupiah(Number(t.amount))}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card>
            <CardHeader title="Tugas terdekat" action={<Link href="/checklist" className="text-sm font-medium text-accent underline-offset-4 hover:underline">Semua tugas</Link>} />
            {d.upcomingTasks.length === 0 ? (
              <EmptyState title="Tidak ada tugas terbuka" action={<ButtonLink href="/checklist" variant="secondary">Tambah tugas</ButtonLink>} />
            ) : (
              <ul className="divide-y divide-line">
                {d.upcomingTasks.map((t) => (
                  <li key={t.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                    <form action={toggleTaskAction}>
                      <input type="hidden" name="id" value={t.id} />
                      <button
                        type="submit"
                        aria-label={`Tandai selesai: ${t.title}`}
                        className="-m-2.5 inline-flex size-11 items-center justify-center"
                      >
                        <span aria-hidden className="size-[18px] rounded-[3px] border-[1.5px] border-line-strong bg-surface" />
                      </button>
                    </form>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-snug font-medium">{t.title}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                        <DueLabel date={t.dueDate} now={d.now} />
                        {t.assignee ? <span className="text-muted">· {t.assignee.user.name.split(" ")[0]}</span> : null}
                        {t.priority === "URGENT" || t.priority === "HIGH" ? <Tag tone={t.priority === "URGENT" ? "danger" : "warn"}>{taskPriorityLabel[t.priority]}</Tag> : null}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {d.reminders.length > 0 ? (
            <Card>
              <CardHeader title="Pengingatmu" sub="Jatuh tempo dalam 7 hari" />
              <ul className="divide-y divide-line">
                {d.reminders.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{r.title}</p>
                      <p className="text-[13px]"><DueLabel date={r.remindAt} now={d.now} /></p>
                    </div>
                    <form action={dismissReminderAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="min-h-11 px-2 text-[13px] text-muted underline underline-offset-4 hover:text-ink">
                        Tutup
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Aktivitas terbaru" />
            {d.activity.length === 0 ? (
              <p className="px-4 py-4 text-sm text-muted sm:px-5">Belum ada aktivitas.</p>
            ) : (
              <ol className="px-4 py-2 sm:px-5">
                {d.activity.map((a) => {
                  const label = (a.metadata as { label?: string } | null)?.label;
                  return (
                    <li key={a.id} className="border-l border-line py-2 pl-4 text-sm">
                      <span className="font-medium">{a.actor?.user.name.split(" ")[0] ?? "Sistem"}</span> {describeActivity(a.action)}
                      {label ? <span className="text-ink"> “{label}”</span> : null}
                      <span className="block text-[12px] text-muted" title={formatDate(a.createdAt, "d MMM yyyy HH:mm")}>
                        {formatDistanceToNow(a.createdAt, { addSuffix: true, locale: idLocale })}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

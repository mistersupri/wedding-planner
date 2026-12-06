import "server-only";
import { prisma } from "@/lib/prisma";
import { summarizeBudget, type TxLike } from "@/lib/finance";

export function toTx(t: { type: TxLike["type"]; status: TxLike["status"]; amount: unknown; vendorId?: string | null; categoryId?: string | null }): TxLike {
  return { type: t.type, status: t.status, amount: Number(t.amount), vendorId: t.vendorId, categoryId: t.categoryId };
}

export async function getMembers(weddingId: string) {
  return prisma.weddingMember.findMany({
    where: { weddingId, status: "ACTIVE" },
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
}

export async function getBudgetSummary(weddingId: string, totalBudget: unknown) {
  const [cats, txs] = await Promise.all([
    prisma.budgetCategory.findMany({ where: { weddingId }, select: { plannedAmount: true } }),
    prisma.financialTransaction.findMany({ where: { weddingId }, select: { type: true, status: true, amount: true } }),
  ]);
  return summarizeBudget(
    totalBudget == null ? null : Number(totalBudget),
    cats.map((c) => Number(c.plannedAmount)),
    txs.map(toTx),
  );
}

export async function getDashboard(weddingId: string, memberId: string) {
  const now = new Date();
  const soon = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const [taskCounts, upcomingTasks, duePayments, activity, reminders] = await Promise.all([
    prisma.task.groupBy({ by: ["status"], where: { weddingId }, _count: true }),
    prisma.task.findMany({
      where: { weddingId, status: { in: ["TODO", "IN_PROGRESS"] } },
      include: { assignee: { include: { user: { select: { name: true } } } } },
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { priority: "desc" }],
      take: 6,
    }),
    prisma.financialTransaction.findMany({
      where: { weddingId, type: "EXPENSE", status: "PLANNED" },
      include: { vendor: { select: { name: true } } },
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { amount: "desc" }],
      take: 5,
    }),
    prisma.activityLog.findMany({
      where: { weddingId },
      include: { actor: { include: { user: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.reminder.findMany({
      where: { weddingId, recipientId: memberId, status: "PENDING", remindAt: { lte: soon } },
      orderBy: { remindAt: "asc" },
      take: 5,
    }),
  ]);
  const count = (s: string) => taskCounts.find((t) => t.status === s)?._count ?? 0;
  const completed = count("COMPLETED");
  // Cancelled tasks are neither work done nor work left (PRD 7.2).
  const totalActive = completed + count("TODO") + count("IN_PROGRESS");
  return { completed, totalActive, upcomingTasks, duePayments, activity, reminders, now };
}

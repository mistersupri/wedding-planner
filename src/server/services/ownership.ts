import "server-only";
import { prisma } from "@/lib/prisma";

// Prisma relations do not stop a request from pointing at another workspace's
// rows. Every optional foreign key coming from a form is checked here first.

export class ForbiddenReference extends Error {}

type Kind = "task" | "vendor" | "category" | "transaction" | "schedule" | "member" | "guest" | "committee";

export async function assertInWedding(weddingId: string, kind: Kind, id: string | null | undefined) {
  if (!id) return null;
  const where = { id, weddingId };
  const found =
    kind === "task"
      ? await prisma.task.findFirst({ where, select: { id: true } })
      : kind === "vendor"
        ? await prisma.vendor.findFirst({ where, select: { id: true } })
        : kind === "category"
          ? await prisma.budgetCategory.findFirst({ where, select: { id: true } })
          : kind === "transaction"
            ? await prisma.financialTransaction.findFirst({ where, select: { id: true } })
            : kind === "schedule"
              ? await prisma.eventSchedule.findFirst({ where, select: { id: true } })
              : kind === "guest"
                ? await prisma.guest.findFirst({ where, select: { id: true } })
                : kind === "committee"
                  ? await prisma.committeeMember.findFirst({ where, select: { id: true } })
                  : await prisma.weddingMember.findFirst({ where: { ...where, status: "ACTIVE" }, select: { id: true } });
  if (!found) throw new ForbiddenReference(`${kind} ${id} is not in this workspace`);
  return id;
}

"use server";

import { prisma } from "@/lib/prisma";
import { requireWeddingAccess } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { refreshWorkspace } from "./_shared";

export type BulkEntity = "task" | "transaction" | "vendor" | "guest" | "committee" | "schedule" | "note";

const MAX_BULK = 500;

export type BulkResult = { ok: boolean; deleted: number; message: string };

/**
 * Deletes several rows of one kind. Every id is re-scoped to the caller's
 * workspace in the same query, so ids from another workspace delete nothing.
 */
export async function bulkDeleteAction(entity: BulkEntity, ids: string[]): Promise<BulkResult> {
  const a = await requireWeddingAccess();
  const unique = [...new Set(ids.filter((x) => typeof x === "string" && x.length > 0))].slice(0, MAX_BULK);
  if (unique.length === 0) return { ok: false, deleted: 0, message: "Pilih data yang ingin dihapus." };
  const where = { id: { in: unique }, weddingId: a.weddingId };

  try {
    const deleted = await prisma.$transaction(async (tx) => {
      let n = 0;
      switch (entity) {
        case "task":
          n = (await tx.task.deleteMany({ where })).count;
          break;
        case "transaction":
          n = (await tx.financialTransaction.deleteMany({ where })).count;
          break;
        case "vendor": {
          // Same rule as deleting one vendor: keep payment history readable.
          const vendors = await tx.vendor.findMany({ where, select: { id: true, name: true } });
          for (const v of vendors) {
            const txs = await tx.financialTransaction.findMany({ where: { vendorId: v.id }, select: { id: true, description: true } });
            for (const t of txs) {
              await tx.financialTransaction.update({ where: { id: t.id }, data: { description: [t.description, `Vendor (dihapus): ${v.name}`].filter(Boolean).join("\n") } });
            }
          }
          n = (await tx.vendor.deleteMany({ where })).count;
          break;
        }
        case "guest":
          n = (await tx.guest.deleteMany({ where })).count;
          break;
        case "committee":
          n = (await tx.committeeMember.deleteMany({ where })).count;
          break;
        case "schedule":
          n = (await tx.eventSchedule.deleteMany({ where })).count;
          break;
        case "note": {
          // PRD 7.6: a decision is never lost silently, so keep each text in the log.
          const notes = await tx.note.findMany({ where });
          for (const note of notes) {
            await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "note.deleted", entityType: "note", entityId: note.id, label: note.title, meta: { previous: { title: note.title, content: note.content, status: note.status } } });
          }
          n = (await tx.note.deleteMany({ where })).count;
          break;
        }
        default:
          return 0;
      }
      if (n > 0) await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "bulk.deleted", entityType: entity, label: `${n} data`, meta: { entity, count: n } });
      return n;
    });
    refreshWorkspace();
    return { ok: true, deleted, message: `${deleted} data dihapus.` };
  } catch (e) {
    console.error(e);
    return { ok: false, deleted: 0, message: "Gagal menghapus. Coba lagi." };
  }
}

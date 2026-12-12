import "server-only";
import type { Prisma, PrismaClient } from "@prisma/client";

type Db = PrismaClient | Prisma.TransactionClient;

export async function logActivity(
  db: Db,
  a: { weddingId: string; actorId: string | null; action: string; entityType: string; entityId?: string | null; label?: string; meta?: Record<string, unknown> },
) {
  await db.activityLog.create({
    data: {
      weddingId: a.weddingId,
      actorId: a.actorId,
      action: a.action,
      entityType: a.entityType,
      entityId: a.entityId ?? null,
      metadata: { label: a.label ?? null, ...(a.meta ?? {}) } as Prisma.InputJsonValue,
    },
  });
}

const verbs: Record<string, string> = {
  "wedding.created": "membuat workspace",
  "wedding.updated": "memperbarui pengaturan pernikahan",
  "member.joined": "bergabung ke workspace",
  "invitation.created": "membuat undangan untuk pasangan",
  "task.created": "menambah tugas",
  "task.updated": "mengubah tugas",
  "task.completed": "menyelesaikan tugas",
  "task.reopened": "membuka lagi tugas",
  "task.deleted": "menghapus tugas",
  "category.created": "menambah kategori anggaran",
  "category.updated": "mengubah kategori anggaran",
  "category.deleted": "menghapus kategori anggaran",
  "transaction.created": "mencatat transaksi",
  "transaction.updated": "mengubah transaksi",
  "transaction.paid": "menandai lunas",
  "transaction.deleted": "menghapus transaksi",
  "budget.updated": "mengubah total anggaran",
  "vendor.created": "menambah vendor",
  "vendor.updated": "mengubah vendor",
  "vendor.deleted": "menghapus vendor",
  "schedule.created": "menambah jadwal",
  "schedule.updated": "mengubah jadwal",
  "schedule.deleted": "menghapus jadwal",
  "document.uploaded": "mengunggah dokumen",
  "document.deleted": "menghapus dokumen",
  "note.created": "menulis catatan",
  "note.updated": "mengubah catatan",
  "note.approved": "menyepakati keputusan",
  "note.deleted": "menghapus catatan",
  "reminder.created": "memasang pengingat",
  "guest.created": "menambah tamu",
  "guest.updated": "mengubah data tamu",
  "guest.deleted": "menghapus tamu",
  "committee.created": "menambah anggota kepanitiaan",
  "committee.updated": "mengubah anggota kepanitiaan",
  "committee.deleted": "menghapus anggota kepanitiaan",
  "bulk.deleted": "menghapus beberapa data sekaligus",
  "import.completed": "mengimpor data dari Excel",
};

export function describeActivity(action: string) {
  return verbs[action] ?? action;
}
